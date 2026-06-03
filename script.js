const header = document.querySelector("[data-header]");
const nav = document.querySelector("[data-nav]");
const navToggle = document.querySelector("[data-nav-toggle]");
const toast = document.querySelector("[data-toast]");

const setHeaderState = () => {
  header?.classList.toggle("scrolled", window.scrollY > 18);
};

setHeaderState();
window.addEventListener("scroll", setHeaderState, { passive: true });

navToggle?.addEventListener("click", () => {
  const isOpen = nav?.classList.toggle("open") ?? false;
  header?.classList.toggle("open", isOpen);
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

document.querySelectorAll(".main-nav a").forEach((link) => {
  link.addEventListener("click", () => {
    nav?.classList.remove("open");
    header?.classList.remove("open");
    navToggle?.setAttribute("aria-expanded", "false");
  });
});

document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    const type = button.dataset.filter;

    document.querySelectorAll("[data-filter]").forEach((item) => {
      item.classList.toggle("active", item === button);
    });

    document.querySelectorAll("[data-type]").forEach((card) => {
      card.classList.toggle("hidden", type !== "all" && card.dataset.type !== type);
    });
  });
});

const showToast = (message) => {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2600);
};

const getRecords = (key) => JSON.parse(localStorage.getItem(key) || "[]");
const setRecords = (key, records) => localStorage.setItem(key, JSON.stringify(records));
const momentsKey = "dtt-moment-photos";
const momentOwnerKey = "dtt-moment-owner";
const momentsApi = "api/moments";
const maxMomentSize = 4 * 1024 * 1024;
let sharedMomentsAvailable = false;

const getMomentOwnerId = () => {
  const existingOwnerId = localStorage.getItem(momentOwnerKey);
  if (existingOwnerId) return existingOwnerId;

  const ownerId = crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  localStorage.setItem(momentOwnerKey, ownerId);
  return ownerId;
};

const momentOwnerId = getMomentOwnerId();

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
  if (size >= 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(size / 1024))} KB`;
};

const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  "\"": "&quot;",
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
    const moments = await requestMomentsApi({ action, ownerId: momentOwnerId, ...payload });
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
      const moments = getRecords(momentsKey).filter((moment) => {
        if (moment.id !== payload.id) return true;
        return moment.ownerId !== momentOwnerId;
      });
      setRecords(momentsKey, moments);
      return moments;
    }
    if (action === "clearMine") {
      const moments = getRecords(momentsKey).filter((moment) => moment.ownerId !== momentOwnerId);
      setRecords(momentsKey, moments);
      return moments;
    }
    return getRecords(momentsKey);
  }
};

const momentsGrid = document.querySelector("[data-moments-grid]");
const momentForm = document.querySelector("[data-moment-form]");
const momentInput = document.querySelector("[data-moment-input]");
const momentCount = document.querySelector("[data-moment-count]");
const clearMomentsButton = document.querySelector("[data-clear-moments]");

const renderMoments = async (knownMoments) => {
  if (!momentsGrid) return;

  const moments = knownMoments || await loadMoments();
  momentCount.textContent = `${moments.length} 张照片 · ${sharedMomentsAvailable ? "共享模式" : "本地演示"}`;

  if (!moments.length) {
    momentsGrid.innerHTML = `
      <article class="empty-moments">
        <strong>还没有上传照片</strong>
        <span>把实践现场、宣讲课堂、服务合影放进这里，形成队伍可下载的影像资料库。</span>
      </article>
    `;
    return;
  }

  momentsGrid.innerHTML = moments.map((moment) => {
    const caption = escapeHTML(moment.caption || "未命名精彩瞬间");
    const name = escapeHTML(moment.name);
    const downloadName = escapeHTML(moment.downloadName);
    const alt = escapeHTML(moment.caption || "实践照片");
    const canDelete = moment.ownerId === momentOwnerId;
    const ownerLabel = canDelete ? "我上传的照片" : "他人上传";

    return `
    <article class="moment-card">
      <img src="${moment.dataUrl}" alt="${alt}">
      <div class="moment-body">
        <h3>${caption}</h3>
        <div class="moment-meta">
          <span>上传时间：${formatTime(moment.uploadedAt)}</span>
          <span>文件：${name} · ${formatSize(moment.size)}</span>
          <span>${ownerLabel}</span>
        </div>
        <div class="moment-actions">
          <a class="btn primary" href="${moment.dataUrl}" download="${downloadName}">下载照片</a>
          ${canDelete ? `<button class="btn ghost danger" type="button" data-delete-moment="${moment.id}">删除</button>` : ""}
        </div>
      </div>
    </article>
  `;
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
        const safeName = file.name.replace(/[\\/:*?"<>|]/g, "_");
        return {
          id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
          name: safeName,
          downloadName: `精彩瞬间-${safeName}`,
          type: file.type,
          size: file.size,
          caption,
          uploadedAt,
          ownerId: momentOwnerId,
          dataUrl
        };
      }));

      const moments = await persistMoments("upload", { moments: additions });
      momentForm.reset();
      await renderMoments(moments);
      showToast(`已上传 ${additions.length} 张照片，可在照片库下载。`);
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
    const moments = await persistMoments("clearMine");
    await renderMoments(moments);
    showToast("已删除你上传的照片，其他用户的照片已保留。");
  });

  renderMoments();
}

const animateCount = (node) => {
  const target = Number(node.dataset.count);
  const duration = 900;
  const start = performance.now();

  const tick = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    node.textContent = Math.round(target * progress);
    if (progress < 1) requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
};

if ("IntersectionObserver" in window) {
  const countObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateCount(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  document.querySelectorAll("[data-count]").forEach((node) => countObserver.observe(node));
} else {
  document.querySelectorAll("[data-count]").forEach((node) => {
    node.textContent = node.dataset.count;
  });
}
