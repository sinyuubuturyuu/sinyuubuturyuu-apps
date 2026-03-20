const MOBILE_APP_PATH = "/sinyuubuturyuu/index.html";
const QR_SIZE = 320;

const elements = {
  hostSelect: document.getElementById("hostSelect"),
  manualHostInput: document.getElementById("manualHostInput"),
  applyManualHostButton: document.getElementById("applyManualHostButton"),
  copyUrlButton: document.getElementById("copyUrlButton"),
  openMobileUrlButton: document.getElementById("openMobileUrlButton"),
  downloadQrButton: document.getElementById("downloadQrButton"),
  installUrlText: document.getElementById("installUrlText"),
  qrImage: document.getElementById("qrImage"),
  statusText: document.getElementById("statusText")
};

const state = {
  port: Number(window.location.port || 8080),
  hostCandidates: [],
  selectedHost: ""
};

void initialize();

async function initialize() {
  bindEvents();

  try {
    const response = await fetch("/__dev/meta", { cache: "no-store" });
    if (!response.ok) {
      throw new Error("failed_to_load_meta");
    }
    const meta = await response.json();
    state.port = Number(meta.port || state.port);
    state.hostCandidates = collectHostCandidates(meta.localAddresses || []);
  } catch (error) {
    console.warn("Failed to load launcher metadata:", error);
    state.hostCandidates = collectHostCandidates([]);
    setStatus("ローカルIPの自動取得に失敗しました。必要なら手入力してください。");
  }

  renderHostOptions();
  updateInstallArtifacts();
}

function bindEvents() {
  elements.hostSelect.addEventListener("change", () => {
    state.selectedHost = String(elements.hostSelect.value || "").trim();
    elements.manualHostInput.value = state.selectedHost;
    updateInstallArtifacts();
  });

  elements.applyManualHostButton.addEventListener("click", () => {
    const manualHost = String(elements.manualHostInput.value || "").trim();
    if (!manualHost) {
      setStatus("IPまたはホスト名を入力してください。");
      return;
    }

    if (!state.hostCandidates.includes(manualHost)) {
      state.hostCandidates.unshift(manualHost);
    }

    state.selectedHost = manualHost;
    renderHostOptions();
    updateInstallArtifacts();
    setStatus("接続先ホストを更新しました。");
  });

  elements.copyUrlButton.addEventListener("click", async () => {
    const installUrl = buildInstallUrl();
    try {
      await navigator.clipboard.writeText(installUrl);
      setStatus("インストールURLをコピーしました。");
    } catch (error) {
      console.warn("Failed to copy install URL:", error);
      setStatus("URLのコピーに失敗しました。表示中のURLを手動でコピーしてください。");
    }
  });

  elements.downloadQrButton.addEventListener("click", () => {
    const qrUrl = buildQrImageUrl(buildInstallUrl());
    const link = document.createElement("a");
    link.href = qrUrl;
    link.download = "sinyuubuturyuu-install-qr.png";
    link.rel = "noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setStatus("QR画像のダウンロードを開始しました。");
  });
}

function collectHostCandidates(addresses) {
  const hosts = [];
  const currentHost = String(window.location.hostname || "").trim();

  if (currentHost && currentHost !== "127.0.0.1" && currentHost !== "localhost") {
    hosts.push(currentHost);
  }

  addresses.forEach((address) => {
    if (address && !hosts.includes(address)) {
      hosts.push(address);
    }
  });

  if (!hosts.length) {
    hosts.push("localhost");
  }

  return hosts;
}

function renderHostOptions() {
  const hostCandidates = [...new Set(state.hostCandidates.filter(Boolean))];
  state.hostCandidates = hostCandidates;
  state.selectedHost = hostCandidates.includes(state.selectedHost)
    ? state.selectedHost
    : (hostCandidates[0] || "localhost");

  elements.hostSelect.innerHTML = "";
  hostCandidates.forEach((host) => {
    const option = new Option(host, host);
    elements.hostSelect.appendChild(option);
  });
  elements.hostSelect.value = state.selectedHost;
  elements.manualHostInput.value = state.selectedHost;
}

function buildInstallUrl() {
  const host = String(state.selectedHost || "localhost").trim();
  return `http://${host}:${state.port}${MOBILE_APP_PATH}`;
}

function buildQrImageUrl(text) {
  const encoded = encodeURIComponent(text);
  return `https://api.qrserver.com/v1/create-qr-code/?size=${QR_SIZE}x${QR_SIZE}&format=png&data=${encoded}`;
}

function updateInstallArtifacts() {
  const installUrl = buildInstallUrl();
  const qrUrl = buildQrImageUrl(installUrl);

  elements.installUrlText.textContent = installUrl;
  elements.openMobileUrlButton.href = installUrl;
  elements.qrImage.src = qrUrl;
  elements.qrImage.alt = `sinyuubuturyuu install QR for ${installUrl}`;
}

function setStatus(message) {
  elements.statusText.textContent = message;
}
