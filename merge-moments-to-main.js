const fs = require("node:fs");
const path = require("node:path");

const main = "D:\\HuaweiMoveData\\Users\\HUAWEI\\Desktop\\三下乡codex网站";
const here = __dirname;

const read = (file) => fs.readFileSync(file, "utf8");
const write = (file, content) => fs.writeFileSync(file, content, "utf8");

const indexPath = path.join(main, "index.html");
const scriptPath = path.join(main, "script.js");
const stylesPath = path.join(main, "styles.css");
const gitignorePath = path.join(main, ".gitignore");

let index = read(indexPath);
if (!index.includes('href="#moments"')) {
  index = index.replace(
    '      <a href="#impact">成果展示</a>',
    '      <a href="#impact">成果展示</a>\n      <a href="#moments">精彩瞬间</a>'
  );
}

if (!index.includes('id="moments"')) {
  const momentsSection = `

    <section class="moments" id="moments">
      <div class="section-head">
        <h2>精彩瞬间照片库</h2>
      </div>
      <div class="moments-layout">
        <form class="moment-uploader" data-moment-form>
          <label class="upload-drop">
            <span>选择照片</span>
            <strong>支持 JPG、PNG、WebP，单张不超过 4MB</strong>
            <input type="file" name="photos" accept="image/*" multiple data-moment-input>
          </label>
          <div class="moment-fields">
            <label>
              拍摄说明
              <input type="text" name="caption" maxlength="36" placeholder="例如：义诊现场、红色课堂、入户调研">
            </label>
            <button class="btn primary" type="submit">上传照片</button>
          </div>
          <p class="storage-note">通过本地服务器运行时启用共享照片库；直接打开 HTML 时自动切换为浏览器本地演示。</p>
        </form>
        <div class="moments-toolbar">
          <strong data-moment-count>0 张照片</strong>
          <button class="btn ghost" type="button" data-clear-moments>清空照片库</button>
        </div>
      </div>
      <div class="moments-grid" data-moments-grid>
        <article class="empty-moments">
          <strong>还没有上传照片</strong>
          <span>把实践现场、宣讲课堂、服务合影放进这里，形成队伍可下载的影像资料库。</span>
        </article>
      </div>
    </section>
`;
  index = index.replace("  </main>", `${momentsSection}\n  </main>`);
}
write(indexPath, index);

let script = read(scriptPath);
script = script.replace(
  'const routedIds = new Set(["home", "services", "journey", "team", "booking", "impact"]);',
  'const routedIds = new Set(["home", "services", "journey", "team", "booking", "impact", "moments"]);'
);

if (!script.includes('dtt-moment-photos')) {
  const momentHelpers = `
const momentsKey = "dtt-moment-photos";
const momentsApi = "api/moments";
const maxMomentSize = 4 * 1024 * 1024;
let sharedMomentsAvailable = false;

const formatTime = (value) => new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false
}).format(new Date(value));

const formatSize = (size) => {
  if (size >= 1024 * 1024) return \`\${(size / 1024 / 1024).toFixed(1)} MB\`;
  return \`\${Math.max(1, Math.round(size / 1024))} KB\`;
};

const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  "\\"": "&quot;",
  "'": "&#39;"
}[char]));

const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.addEventListener("load", () => resolve(reader.result));
  reader.addEventListener("error", () => reject(new Error("照片读取失败")));
  reader.readAsDataURL(file);
});

const canUseMomentsApi = () => ["http:", "https:"].includes(window.location.protocol);

const requestMomentsApi = async (payload) => {
  if (!canUseMomentsApi()) throw new Error("当前不是服务器模式");

  const options = payload
    ? {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }
    : { cache: "no-store" };

  const response = await fetch(momentsApi, options);
  if (!response.ok) throw new Error("照片接口不可用");
  return response.json();
};

const loadMoments = async () => {
  try {
    const moments = await requestMomentsApi();
    sharedMomentsAvailable = true;
    return moments;
  } catch (error) {
    sharedMomentsAvailable = false;
    return getRecords(momentsKey);
  }
};

const persistMoments = async (action, payload = {}) => {
  try {
    const moments = await requestMomentsApi({ action, ...payload });
    sharedMomentsAvailable = true;
    return moments;
  } catch (error) {
    sharedMomentsAvailable = false;
    if (action === "upload") {
      const moments = [...payload.moments, ...getRecords(momentsKey)];
      setRecords(momentsKey, moments);
      return moments;
    }
    if (action === "delete") {
      const moments = getRecords(momentsKey).filter((moment) => moment.id !== payload.id);
      setRecords(momentsKey, moments);
      return moments;
    }
    if (action === "clear") {
      setRecords(momentsKey, []);
      return [];
    }
    return getRecords(momentsKey);
  }
};
`;

  const momentUi = `
const momentsGrid = document.querySelector("[data-moments-grid]");
const momentForm = document.querySelector("[data-moment-form]");
const momentInput = document.querySelector("[data-moment-input]");
const momentCount = document.querySelector("[data-moment-count]");
const clearMomentsButton = document.querySelector("[data-clear-moments]");

const renderMoments = async (knownMoments) => {
  if (!momentsGrid) return;

  const moments = knownMoments || await loadMoments();
  momentCount.textContent = \`\${moments.length} 张照片 · \${sharedMomentsAvailable ? "共享模式" : "本地演示"}\`;

  if (!moments.length) {
    momentsGrid.innerHTML = \`
      <article class="empty-moments">
        <strong>还没有上传照片</strong>
        <span>把实践现场、宣讲课堂、服务合影放进这里，形成队伍可下载的影像资料库。</span>
      </article>
    \`;
    return;
  }

  momentsGrid.innerHTML = moments.map((moment) => {
    const caption = escapeHTML(moment.caption || "未命名精彩瞬间");
    const name = escapeHTML(moment.name);
    const downloadName = escapeHTML(moment.downloadName);
    const alt = escapeHTML(moment.caption || "实践照片");

    return \`
    <article class="moment-card">
      <img src="\${moment.dataUrl}" alt="\${alt}">
      <div class="moment-body">
        <h3>\${caption}</h3>
        <div class="moment-meta">
          <span>上传时间：\${formatTime(moment.uploadedAt)}</span>
          <span>文件：\${name} · \${formatSize(moment.size)}</span>
        </div>
        <div class="moment-actions">
          <a class="btn primary" href="\${moment.dataUrl}" download="\${downloadName}">下载照片</a>
          <button class="btn ghost" type="button" data-delete-moment="\${moment.id}">删除</button>
        </div>
      </div>
    </article>
  \`;
  }).join("");
};

if (momentForm) {
  momentForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const files = Array.from(momentInput.files || []);
    const caption = new FormData(momentForm).get("caption").trim();
    const validFiles = files.filter((file) => file.type.startsWith("image/") && file.size <= maxMomentSize);

    if (!files.length) {
      showToast("请先选择要上传的照片。");
      return;
    }

    if (validFiles.length !== files.length) {
      showToast("已跳过非图片或超过 4MB 的文件。");
    }

    if (!validFiles.length) return;

    try {
      const uploadedAt = new Date().toISOString();
      const additions = await Promise.all(validFiles.map(async (file) => {
        const dataUrl = await readFileAsDataUrl(file);
        const safeName = file.name.replace(/[\\\\/:*?"<>|]/g, "_");
        return {
          id: \`\${Date.now()}-\${Math.random().toString(16).slice(2)}\`,
          name: safeName,
          downloadName: \`精彩瞬间-\${safeName}\`,
          type: file.type,
          size: file.size,
          caption,
          uploadedAt,
          dataUrl
        };
      }));

      const moments = await persistMoments("upload", { moments: additions });
      momentForm.reset();
      await renderMoments(moments);
      showToast(\`已上传 \${additions.length} 张照片，可在照片库下载。\`);
    } catch (error) {
      showToast("照片保存失败，可能是浏览器本地空间不足。");
    }
  });

  momentsGrid.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-delete-moment]");
    if (!button) return;

    const moments = await persistMoments("delete", { id: button.dataset.deleteMoment });
    await renderMoments(moments);
    showToast("照片已删除。");
  });

  clearMomentsButton.addEventListener("click", async () => {
    const moments = await persistMoments("clear");
    await renderMoments(moments);
    showToast("照片库已清空。");
  });

  renderMoments();
}
`;

  script = script.replace(
    "const setRecords = (key, records) => localStorage.setItem(key, JSON.stringify(records));",
    `const setRecords = (key, records) => localStorage.setItem(key, JSON.stringify(records));\n\n${momentHelpers}`
  );
  script = script.replace("const animateCount = (node) => {", `${momentUi}\nconst animateCount = (node) => {`);
}
write(scriptPath, script);

let styles = read(stylesPath);
if (!styles.includes(".ghost")) {
  styles = styles.replace(
    ".secondary {",
    `.ghost {
  color: var(--deep-red);
  background: #fff8ed;
  border: 1px solid var(--line);
  box-shadow: none;
}

.secondary {`
  );
}

if (!styles.includes(".moments-layout")) {
  const momentCss = `
.moments-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 18px;
  align-items: end;
  margin-bottom: 24px;
}

.moment-uploader {
  display: grid;
  gap: 16px;
  padding: 22px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.78);
  box-shadow: var(--shadow);
}

.upload-drop {
  position: relative;
  display: grid;
  gap: 6px;
  min-height: 126px;
  place-items: center;
  border: 2px dashed #d8b895;
  border-radius: 8px;
  background: #fff8ed;
  text-align: center;
  cursor: pointer;
}

.upload-drop span {
  color: var(--deep-red);
  font-size: 24px;
  font-weight: 900;
}

.upload-drop strong,
.storage-note {
  color: var(--muted);
  font-size: 14px;
}

.upload-drop input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}

.moment-fields {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 14px;
  align-items: end;
}

.storage-note {
  margin: 0;
}

.moments-toolbar {
  display: grid;
  gap: 12px;
  justify-items: end;
}

.moments-toolbar strong {
  color: var(--green);
  font-size: 18px;
}

.moments-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.moment-card,
.empty-moments {
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--white);
  box-shadow: var(--shadow);
}

.moment-card {
  display: grid;
  grid-template-rows: auto 1fr;
}

.moment-card img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  background: #f3eadc;
}

.moment-body {
  display: grid;
  gap: 10px;
  padding: 16px;
}

.moment-body h3 {
  margin: 0;
  font-size: 18px;
}

.moment-meta {
  display: grid;
  gap: 2px;
  color: var(--muted);
  font-size: 13px;
}

.moment-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 4px;
}

.moment-actions .btn {
  min-height: 38px;
  padding: 8px 14px;
  font-size: 14px;
}

.empty-moments {
  grid-column: 1 / -1;
  display: grid;
  place-items: center;
  gap: 8px;
  min-height: 180px;
  padding: 24px;
  color: var(--muted);
  text-align: center;
}

.empty-moments strong {
  color: var(--deep-red);
  font-size: 22px;
}
`;
  styles = styles.replace(".site-footer {", `${momentCss}\n.site-footer {`);
  styles = styles.replace("  .gallery {", "  .gallery,\n  .moments-grid {");
  styles = styles.replace("  .smart-form.compact {", "  .smart-form.compact,\n  .moments-layout,\n  .moment-fields {");
  styles = styles.replace("  .gallery,\n  .smart-form {", "  .gallery,\n  .moments-grid,\n  .smart-form {");
}
write(stylesPath, styles);

for (const file of ["server.js", "server.ps1", "打开本地网站.cmd"]) {
  fs.copyFileSync(path.join(here, file), path.join(main, file));
}

if (fs.existsSync(gitignorePath)) {
  const gitignore = read(gitignorePath);
  if (!gitignore.includes("uploads/")) {
    write(gitignorePath, `${gitignore.trimEnd()}\nuploads/\n`);
  }
}

console.log("已合并精彩瞬间到桌面主干网站。请刷新 http://localhost:8080/index.html#moments");
