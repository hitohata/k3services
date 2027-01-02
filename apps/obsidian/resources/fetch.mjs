import http from "node:http"
import fs from "node:fs"
import { promisify } from "node:util"
import { execFile } from "node:child_process"
import { setTimeout as sleep } from "node:timers/promises"

const remote = new URL(process.env.COUCH_URL)
const auth = "Basic " + Buffer.from(process.env.DB_USER + ":" + process.env.DB_PASSWORD).toString("base64")
const db = "/obsidian"
const local = new Map()

// PouchDB checkpoints and LiveSync's device registration last for one fetch.
// Never forward a write, including writes to CouchDB's _local documents.
const server = http.createServer(async (req, res) => {
  const path = req.url.split("?")[0]
  const key = decodeURIComponent(path)
  if (key.startsWith(db + "/_local/")) {
    if (req.method === "PUT") {
      let body = ""
      for await (const chunk of req) body += chunk
      const doc = JSON.parse(body)
      const rev = "0-" + (Number(doc._rev?.split("-")[1] || 0) + 1)
      local.set(key, { ...doc, _rev: rev })
      res.writeHead(201, {"content-type":"application/json"})
      return res.end(JSON.stringify({ok:true, id:doc._id, rev}))
    }
    if (local.has(key)) return res.end(JSON.stringify(local.get(key)))
  }
  if (!["GET","HEAD"].includes(req.method) &&
      !(req.method === "POST" && /^\/obsidian\/_(bulk_get|all_docs|changes)$/.test(path))) {
    res.writeHead(403)
    return res.end('{"error":"forbidden"}')
  }
  const upstream = http.request(remote, {
    path:req.url, method:req.method,
    headers:{...req.headers, host:remote.host, authorization:auth}
  }, response => {
    res.writeHead(response.statusCode, response.headers)
    response.pipe(res)
  })
  upstream.on("error", () => res.destroy())
  req.pipe(upstream)
})
server.listen(15984, "127.0.0.1")

async function databaseInfo() {
  const response = await fetch(new URL(db, remote), {
    headers:{authorization:auth}, signal:AbortSignal.timeout(10000)
  })
  if (!response.ok) throw Error("CouchDB HTTP " + response.status)
  return response.json()
}

async function snapshot(empty) {
  local.clear()
  fs.rmSync("/data/work", {recursive:true, force:true})
  fs.mkdirSync("/data/work")
  fs.rmSync("/input/vault", {recursive:true, force:true})
  fs.mkdirSync("/input/vault")
  // The first LiveSync client initializes the remote metadata.
  if (empty) return
  const settings = {
    // Match the first desktop client. Explicit sync-options take precedence.
    pathNormalizationVersion:1, handleFilenameCaseSensitive:false,
    E2EEAlgorithm:"v2", usePathObfuscation:false, idDerivationVersion:0,
    hashAlg:"xxhash64", chunkSplitterVersion:"v3-rabin-karp", useEden:false,
    usePluginSyncV2:true,
    ...JSON.parse(process.env.SYNC_OPTIONS || "{}"),
    couchDB_URI:"http://127.0.0.1:15984", couchDB_DBNAME:"obsidian",
    couchDB_USER:"local", couchDB_PASSWORD:"local",
    encrypt:true, passphrase:process.env.PASSPHRASE, isConfigured:true
  }
  const file = "/data/work/settings.json"
  fs.writeFileSync(file, JSON.stringify(settings), {mode:0o600})
  await promisify(execFile)("livesync-cli",
    ["--settings", file, "--vault", "/input/vault", "fetch", "--force"],
    {timeout:600000, env:{PATH:process.env.PATH, HOME:"/data", LIVESYNC_DB_PATH:"/data/work"}})
}

if (!process.env.PASSPHRASE) throw Error("Missing LiveSync passphrase")
let last, pending, since
for (;;) {
  try {
    const {update_seq: seq, doc_count} = await databaseInfo()
    if (fs.existsSync("/input/failed")) {
      fs.unlinkSync("/input/failed")
      last = undefined
    }
    if (seq !== pending) {
      pending = seq
      since = Date.now()
    }
    if (fs.existsSync("/input/ready")) { await sleep(5000); continue }
    if (seq !== last && (last === undefined || Date.now() - since >= 30000)) {
      await snapshot(doc_count === 0)
      if ((await databaseInfo()).update_seq === seq) {
        fs.writeFileSync("/input/ready","")
        last = seq
        console.log("Snapshot ready")
      }
    }
  } catch (error) {
    // Do not log raw CLI output, which may include private note paths.
    const reason = error.stderr?.includes("different path identity versions")
      ? "path identity mismatch: check pathNormalizationVersion"
      : error.stderr?.includes("Some mismatches have been detected")
        ? "LiveSync settings mismatch: compare client and reader sync-options"
        : error.code || error.message.split("\n")[0]
    console.error("Snapshot failed", reason)
    await sleep(30000)
  }
  await sleep(5000)
}
