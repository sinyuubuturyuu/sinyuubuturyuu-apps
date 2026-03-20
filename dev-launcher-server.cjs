const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const rootDir = __dirname;
const port = Number(process.argv[2] || process.env.PORT || 8080);
const host = process.env.HOST || "0.0.0.0";

const mimeTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".svg", "image/svg+xml"],
  [".webmanifest", "application/manifest+json; charset=utf-8"],
  [".xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  [".ico", "image/x-icon"]
]);

function send(response, statusCode, headers, body) {
  response.writeHead(statusCode, headers);
  response.end(body);
}

function isPrivateIpv4(address) {
  return /^10\./.test(address)
    || /^192\.168\./.test(address)
    || /^172\.(1[6-9]|2\d|3[0-1])\./.test(address);
}

function getLocalAddresses() {
  const interfaces = os.networkInterfaces();
  const addresses = [];

  Object.values(interfaces).forEach((entries) => {
    (entries || []).forEach((entry) => {
      if (!entry || entry.internal || entry.family !== "IPv4" || !entry.address) {
        return;
      }
      if (!isPrivateIpv4(entry.address)) {
        return;
      }
      if (!addresses.includes(entry.address)) {
        addresses.push(entry.address);
      }
    });
  });

  return addresses;
}

function safeResolve(requestPath) {
  const decodedPath = decodeURIComponent((requestPath || "/").split("?")[0]);
  const normalizedPath = decodedPath === "/" ? "/index.html" : decodedPath;
  const resolvedPath = path.resolve(rootDir, "." + normalizedPath);

  if (!resolvedPath.startsWith(rootDir)) {
    return null;
  }

  return resolvedPath;
}

function serveJson(response, payload) {
  send(
    response,
    200,
    {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    },
    JSON.stringify(payload, null, 2)
  );
}

const server = http.createServer((request, response) => {
  if ((request.url || "").startsWith("/__dev/meta")) {
    serveJson(response, {
      port,
      host,
      localAddresses: getLocalAddresses(),
      mobileAppPath: "/sinyuubuturyuu/index.html",
      pcAppPath: "/sinyuubuturyuu-pc/index.html"
    });
    return;
  }

  const resolvedPath = safeResolve(request.url || "/");
  if (!resolvedPath) {
    send(response, 403, { "Content-Type": "text/plain; charset=utf-8" }, "Forbidden");
    return;
  }

  fs.stat(resolvedPath, (statError, stats) => {
    if (statError) {
      send(response, 404, { "Content-Type": "text/plain; charset=utf-8" }, "Not Found");
      return;
    }

    const filePath = stats.isDirectory() ? path.join(resolvedPath, "index.html") : resolvedPath;
    fs.readFile(filePath, (readError, data) => {
      if (readError) {
        send(response, 404, { "Content-Type": "text/plain; charset=utf-8" }, "Not Found");
        return;
      }

      const extension = path.extname(filePath).toLowerCase();
      const contentType = mimeTypes.get(extension) || "application/octet-stream";
      send(response, 200, { "Content-Type": contentType, "Cache-Control": "no-store" }, data);
    });
  });
});

server.listen(port, host, () => {
  const localhostUrl = `http://127.0.0.1:${port}`;
  console.log(`Launcher server running at ${localhostUrl}`);

  const localAddresses = getLocalAddresses();
  if (localAddresses.length) {
    console.log("LAN URLs:");
    localAddresses.forEach((address) => {
      console.log(`  http://${address}:${port}`);
    });
  } else {
    console.log("LAN URLs: not found");
  }
});
