/* ==========================================================================
   MD工作台 (TheMarkDown工作台 / TMD工作台) — 核心引擎与本地原生交互
   零外部依赖 · 纯本地离线 · 虚拟分组拖拽 · 真实路径与文件复制 · 100% 中文
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY_DOCS = "qingjian_local_drafts_v1";
  const STORAGE_KEY_PREFS = "qingjian_prefs_v2";
  const STORAGE_KEY_SLOTS = "qingjian_save_slots_v1";
  const STORAGE_KEY_VFOLDERS = "tmd_virtual_folders_v1";
  const MAX_HISTORY_STEPS = 150;

  const WELCOME_MARKDOWN = `# 欢迎来到「MD工作台」

这里是你电脑里的**纯本地极简写作空间**（正式全称：**TheMarkDown 工作台**，江湖简称 **TMD 工作台**）。没有账号登录、没有弹窗打扰、没有看不懂的英文提示，只有干净透亮的纸面，让思绪自然流淌。

> 好的工具应当像空气一样轻盈，让你专注于正在表达的想法本身。

## 三十秒上手指南

- [x] **随时切换视图**：点击顶部中央的「写作 / 对照 / 阅读」胶囊，在专注码字和优雅阅读之间自由切换
- [x] **虚拟分组与拖拽排序**：点击左侧「+ 分组」整理思绪，文件可以自由拖进拖出、上下排序，**绝不影响硬盘真实路径**
- [ ] **试试勾选这个待办**：在右侧预览里直接点一下前面的小方框，左边的源码会自动同步更新！
- [ ] **试试斜杠快捷菜单**：在下面空行里输入一个斜杠 \`/\`，就能一键插入标题、!!经典标红!!、待办或表格

> [!TIP]
> 选中任意一段文字，上方会轻轻浮出一个格式小气泡，可以一键**加粗**、*斜体*、!!经典标红!!、==荧光高亮==或添加链接，完全不用死记语法！

## 排版质感展示

### 优雅的表格

| 快捷键 | 功能说明 | 适用场景 |
| :--- | :--- | :--- |
| \`Ctrl + S\` | 保存到本地文件 | 随时落盘，开启自动保存更省心 |
| \`Ctrl + Z / Y\` | 独立百步撤销 / 重做 | 写作、标红、读档都能稳稳撤回 |
| \`Ctrl + Shift + R\` | 经典标红强调 | 一键圈出核心重点 |
| \`右上角 ⋮ 菜单\` | 一键复制路径 / 复制文件本身 | 发给本机 Agent 或直接粘贴发微信 |

### 干净的代码卡片

\`\`\`markdown
# 我的灵感笔记
- 把脑海里一闪而过的念头记下来
- 慢慢整理成清晰的作品
\`\`\`

---

点一下右上角的**调色盘图标**，可以切换 **12 套清透动态色卡**（每套都配浅色 + 夜间模式），还有顶部**游戏式 3 档版本存档**与三栏自由拖拽调宽。祝你写作愉快！
`;

  const SLASH_COMMANDS = [
    { label: "大标题", hint: "# 标题", insert: "# ", cursorOffset: 0 },
    { label: "中标题", hint: "## 标题", insert: "## ", cursorOffset: 0 },
    { label: "小标题", hint: "### 标题", insert: "### ", cursorOffset: 0 },
    { label: "经典标红", hint: "!!重点!!", insert: "!!重点文字!!", cursorOffset: -2 },
    { label: "待办清单", hint: "- [ ] 任务", insert: "- [ ] ", cursorOffset: 0 },
    { label: "无序列表", hint: "- 项目", insert: "- ", cursorOffset: 0 },
    { label: "编号列表", hint: "1. 项目", insert: "1. ", cursorOffset: 0 },
    { label: "引用语录", hint: "> 引用", insert: "> ", cursorOffset: 0 },
    { label: "灵感提示卡", hint: "> [!TIP]", insert: "> [!TIP]\n> ", cursorOffset: 0 },
    { label: "代码块", hint: "```", insert: "```\n\n```", cursorOffset: -4 },
    {
      label: "三列表格",
      hint: "| 列1 | 列2 |",
      insert: "| 栏目一 | 栏目二 | 栏目三 |\n| :--- | :--- | :--- |\n| 内容 | 内容 | 内容 |\n",
      cursorOffset: 0,
    },
    { label: "优雅分割线", hint: "---", insert: "---\n", cursorOffset: 0 },
  ];

  // ---------------- DOM 引用 ----------------
  const els = {
    appShell: document.getElementById("appShell"),
    sidebar: document.getElementById("sidebar"),
    fileList: document.getElementById("fileList"),
    fileSearchInput: document.getElementById("fileSearchInput"),
    sidebarSectionTitle: document.getElementById("sidebarSectionTitle"),
    btnNewVFolder: document.getElementById("btnNewVFolder"),
    btnRefreshFolder: document.getElementById("btnRefreshFolder"),
    btnExitFolder: document.getElementById("btnExitFolder"),
    addMenuWrap: document.getElementById("addMenuWrap"),
    btnAddMenu: document.getElementById("btnAddMenu"),
    btnNewDoc: document.getElementById("btnNewDoc"),
    btnOpenFile: document.getElementById("btnOpenFile"),
    btnOpenFolder: document.getElementById("btnOpenFolder"),
    metaThemeColor: document.getElementById("metaThemeColor"),
    autoSaveToggle: document.getElementById("autoSaveToggle"),
    autoSaveSwitch: document.getElementById("autoSaveSwitch"),

    btnToggleSidebar: document.getElementById("btnToggleSidebar"),
    btnCloseSidebarMobile: document.getElementById("btnCloseSidebarMobile"),
    docTitleInput: document.getElementById("docTitleInput"),
    saveStatusText: document.getElementById("saveStatusText"),
    btnUndo: document.getElementById("btnUndo"),
    btnRedo: document.getElementById("btnRedo"),
    btnSave: document.getElementById("btnSave"),
    btnSaveSlots: document.getElementById("btnSaveSlots"),
    slotCountDot: document.getElementById("slotCountDot"),
    slotsPopover: document.getElementById("slotsPopover"),
    slotsList: document.getElementById("slotsList"),
    btnToggleToc: document.getElementById("btnToggleToc"),
    btnAppearance: document.getElementById("btnAppearance"),
    btnThemeToggle: document.getElementById("btnThemeToggle"),
    iconSun: document.getElementById("iconSun"),
    iconMoon: document.getElementById("iconMoon"),
    btnMoreMenu: document.getElementById("btnMoreMenu"),

    panesContainer: document.getElementById("panesContainer"),
    editorPane: document.getElementById("editorPane"),
    previewPane: document.getElementById("previewPane"),
    resizerSidebar: document.getElementById("resizerSidebar"),
    resizerSplit: document.getElementById("resizerSplit"),
    resizerToc: document.getElementById("resizerToc"),
    editorTextarea: document.getElementById("editorTextarea"),
    previewContent: document.getElementById("previewContent"),
    tocPanel: document.getElementById("tocPanel"),
    tocList: document.getElementById("tocList"),

    statWords: document.getElementById("statWords"),
    statReadTime: document.getElementById("statReadTime"),
    btnFocusMode: document.getElementById("btnFocusMode"),
    btnExitFocus: document.getElementById("btnExitFocus"),

    appearancePopover: document.getElementById("appearancePopover"),
    morePopover: document.getElementById("morePopover"),
    btnFontSmaller: document.getElementById("btnFontSmaller"),
    btnFontLarger: document.getElementById("btnFontLarger"),
    fontSizeValue: document.getElementById("fontSizeValue"),
    serifSwitch: document.getElementById("serifSwitch"),

    btnCopyPath: document.getElementById("btnCopyPath"),
    btnCopyFileObj: document.getElementById("btnCopyFileObj"),
    btnRevealFile: document.getElementById("btnRevealFile"),
    btnSaveAs: document.getElementById("btnSaveAs"),
    btnExportHtml: document.getElementById("btnExportHtml"),
    btnPrintPdf: document.getElementById("btnPrintPdf"),
    btnCopyMarkdown: document.getElementById("btnCopyMarkdown"),
    btnLoadGuide: document.getElementById("btnLoadGuide"),
    docCreatedAtRow: document.getElementById("docCreatedAtRow"),

    modalBackdrop: document.getElementById("modalBackdrop"),
    modalTitle: document.getElementById("modalTitle"),
    modalDesc: document.getElementById("modalDesc"),
    modalInput: document.getElementById("modalInput"),
    modalActions: document.getElementById("modalActions"),

    selectionToolbar: document.getElementById("selectionToolbar"),
    slashMenu: document.getElementById("slashMenu"),
    slashList: document.getElementById("slashList"),
    dropOverlay: document.getElementById("dropOverlay"),
    snackbar: document.getElementById("snackbar"),
    fallbackFileInput: document.getElementById("fallbackFileInput"),
  };

  // ---------------- 应用状态 ----------------
  const state = {
    prefs: {
      palette: "sky",
      theme: "light",
      fontSize: 16,
      serif: false,
      mode: "split",
      sidebarCollapsed: false,
      tocOpen: false,
      autoSave: true,
      sidebarWidth: 268,
      splitRatio: 50,
      tocWidth: 232,
    },
    drafts: [],
    virtualFolders: [],
    folderHandle: null,
    folderRealPath: "",
    folderName: "",
    folderFiles: [],
    activeDoc: null,
    hasLocalBridge: false,
    dragItem: null,
    historyMap: new Map(),
    historyTimer: null,
    saveSlotsMap: {},
    searchQuery: "",
    slashOpen: false,
    slashIndex: 0,
    slashTriggerPos: -1,
    isSyncingScroll: false,
    autoSaveTimer: null,
    snackbarTimer: null,
  };

  const hasFileSystemAPI =
    typeof window.showOpenFilePicker === "function" && window.isSecureContext;

  // ========================================================================
  // 1. 内置离线 Markdown 解析引擎
  // ========================================================================
  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeUrl(url) {
    const trimmed = url.trim();
    if (/^(javascript|vbscript|data:text\/html)/i.test(trimmed)) {
      return "#";
    }
    return trimmed;
  }

  function renderInline(raw) {
    const codeTokens = [];
    let text = raw.replace(/`([^`\n]+)`/g, (_, code) => {
      const idx = codeTokens.length;
      codeTokens.push(`<code>${escapeHtml(code)}</code>`);
      return `\u0000CODE${idx}\u0000`;
    });

    text = escapeHtml(text);

    // 图片 ![alt](src) — 自动解析当前本地文档的相对路径图片
    text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_, alt, src, title) => {
      const safeSrc = sanitizeUrl(src);
      let resolvedSrc = safeSrc;
      const isRemoteOrData = /^(https?:|data:|blob:|\/api\/)/i.test(safeSrc);
      if (!isRemoteOrData && state.hasLocalBridge && state.activeDoc && state.activeDoc.realPath) {
        const rawSrc = safeSrc.replace(/&amp;/g, "&");
        resolvedSrc =
          `/api/local-image?base=${encodeURIComponent(state.activeDoc.realPath)}` +
          `&src=${encodeURIComponent(rawSrc)}`;
      }
      const titleAttr = title ? ` title="${title}"` : "";
      return `<img src="${resolvedSrc}" alt="${alt}"${titleAttr} loading="lazy" />`;
    });

    // 超链接 [label](url)
    text = text.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_, label, href, title) => {
      const safeHref = sanitizeUrl(href);
      const titleAttr = title ? ` title="${title}"` : "";
      return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer"${titleAttr}>${label}</a>`;
    });

    // 粗斜体 / 粗体 / 斜体 / 删除线 / 经典标红 / 高亮
    text = text.replace(/\*\*\*([^\s*](?:.*?[^\s*])?)\*\*\*/g, "<strong><em>$1</em></strong>");
    text = text.replace(/\*\*([^\s*](?:.*?[^\s*])?)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/__([^\s_](?:.*?[^\s_])?)__/g, "<strong>$1</strong>");
    text = text.replace(/(?<!\*)\*([^\s*](?:[^*]*?[^\s*])?)\*(?!\*)/g, "<em>$1</em>");
    text = text.replace(/~~([^~]+)~~/g, "<del>$1</del>");
    text = text.replace(/!!([^!\n]+)!!/g, '<span class="md-red">$1</span>');
    text = text.replace(
      /&lt;(?:span\s+style=&quot;[^&]*color\s*:\s*(?:red|#[0-9a-fA-F]{3,6})[^&]*&quot;|font\s+color=&quot;[^&]*&quot;)&gt;(.*?)&lt;\/(?:span|font)&gt;/gi,
      '<span class="md-red">$1</span>'
    );
    text = text.replace(/==([^=]+)==/g, "<mark>$1</mark>");

    text = text.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeTokens[Number(idx)] || "");
    return text;
  }

  function isTableSeparator(line) {
    return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
  }

  function splitTableRow(line) {
    let trimmed = line.trim();
    if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
    if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
    return trimmed.split("|").map((cell) => cell.trim());
  }

  function parseMarkdown(source) {
    const lines = source.replace(/\r\n?/g, "\n").split("\n");
    const htmlParts = [];
    const toc = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (/^\s*$/.test(line)) {
        i++;
        continue;
      }

      // 1. 代码块
      const fenceMatch = line.match(/^\s*(`{3,}|~{3,})\s*([^\s`~]*)\s*$/);
      if (fenceMatch) {
        const fenceChar = fenceMatch[1][0];
        const fenceLen = fenceMatch[1].length;
        const lang = fenceMatch[2] || "文本";
        const codeLines = [];
        i++;
        while (i < lines.length) {
          const closeRe = new RegExp(`^\\s*${fenceChar}{${fenceLen},}\\s*$`);
          if (closeRe.test(lines[i])) {
            i++;
            break;
          }
          codeLines.push(lines[i]);
          i++;
        }
        const rawCode = codeLines.join("\n");
        const encoded = encodeURIComponent(rawCode);
        htmlParts.push(
          `<div class="code-block-wrap">` +
            `<div class="code-block-header"><span>${escapeHtml(lang)}</span>` +
            `<button class="code-copy-btn" data-copy="${encoded}">复制</button></div>` +
            `<pre><code>${escapeHtml(rawCode)}</code></pre>` +
          `</div>`
        );
        continue;
      }

      // 2. 标题
      const headingMatch = line.match(/^\s*(#{1,6})\s+(.+?)\s*#*\s*$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const rawText = headingMatch[2];
        const plainText = rawText.replace(/[*_`~=\[\]()]/g, "").trim();
        const id = `heading-${toc.length}`;
        toc.push({ id, level, text: plainText, line: i });
        htmlParts.push(`<h${level} id="${id}">${renderInline(rawText)}</h${level}>`);
        i++;
        continue;
      }

      // 3. 分割线
      if (/^\s*(?:[-*_]\s*){3,}$/.test(line)) {
        htmlParts.push("<hr />");
        i++;
        continue;
      }

      // 4. 表格
      if (line.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        const headers = splitTableRow(line);
        const aligns = splitTableRow(lines[i + 1]).map((cell) => {
          if (cell.startsWith(":") && cell.endsWith(":")) return "center";
          if (cell.endsWith(":")) return "right";
          return "left";
        });
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].includes("|") && !/^\s*$/.test(lines[i])) {
          rows.push(splitTableRow(lines[i]));
          i++;
        }
        let tableHtml = `<div class="table-wrap"><table><thead><tr>`;
        headers.forEach((h, idx) => {
          const al = aligns[idx] || "left";
          tableHtml += `<th style="text-align:${al}">${renderInline(h)}</th>`;
        });
        tableHtml += `</tr></thead><tbody>`;
        rows.forEach((r) => {
          tableHtml += `<tr>`;
          headers.forEach((_, idx) => {
            const al = aligns[idx] || "left";
            tableHtml += `<td style="text-align:${al}">${renderInline(r[idx] || "")}</td>`;
          });
          tableHtml += `</tr>`;
        });
        tableHtml += `</tbody></table></div>`;
        htmlParts.push(tableHtml);
        continue;
      }

      // 5. 引用块与中文提示卡
      if (/^\s*>\s?/.test(line)) {
        const quoteLines = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          quoteLines.push(lines[i].replace(/^\s*>\s?/, ""));
          i++;
        }
        const calloutMatch = quoteLines[0] && quoteLines[0].match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/i);
        if (calloutMatch) {
          const typeMap = {
            NOTE: "备忘说明",
            TIP: "灵感小贴士",
            IMPORTANT: "重要提示",
            WARNING: "需要注意",
            CAUTION: "特别留意",
          };
          const label = typeMap[calloutMatch[1].toUpperCase()] || "提示";
          const innerBody = quoteLines
            .slice(1)
            .map((l) => (l.trim() ? `<p>${renderInline(l)}</p>` : ""))
            .join("");
          htmlParts.push(
            `<div class="callout"><div class="callout-title">${label}</div>${innerBody}</div>`
          );
        } else {
          const innerBody = quoteLines
            .map((l) => (l.trim() ? `<p>${renderInline(l)}</p>` : ""))
            .join("");
          htmlParts.push(`<blockquote>${innerBody}</blockquote>`);
        }
        continue;
      }

      // 6. 无序 / 待办列表
      if (/^\s*[-*+]\s+/.test(line)) {
        const isTask = /^\s*[-*+]\s+\[[ xX]\]\s*/.test(line);
        const listItems = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          const taskMatch = lines[i].match(/^\s*[-*+]\s+\[([ xX])\]\s*(.*)$/);
          if (taskMatch) {
            const checked = taskMatch[1].toLowerCase() === "x";
            listItems.push(
              `<li class="task-item${checked ? " done" : ""}">` +
                `<input type="checkbox" class="task-checkbox" data-line="${i}" ${checked ? "checked" : ""} />` +
                `<span class="task-text">${renderInline(taskMatch[2])}</span>` +
              `</li>`
            );
          } else {
            const itemText = lines[i].replace(/^\s*[-*+]\s+/, "");
            listItems.push(`<li>${renderInline(itemText)}</li>`);
          }
          i++;
        }
        htmlParts.push(`<ul${isTask ? ' class="task-list"' : ""}>${listItems.join("")}</ul>`);
        continue;
      }

      // 7. 有序列表
      if (/^\s*\d+\.\s+/.test(line)) {
        const listItems = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          const itemText = lines[i].replace(/^\s*\d+\.\s+/, "");
          listItems.push(`<li>${renderInline(itemText)}</li>`);
          i++;
        }
        htmlParts.push(`<ol>${listItems.join("")}</ol>`);
        continue;
      }

      // 8. 普通段落
      const paraLines = [];
      while (
        i < lines.length &&
        !/^\s*$/.test(lines[i]) &&
        !/^\s*(#{1,6}\s+|[-*+]\s+|\d+\.\s+|>\s?|(`{3,}|~{3,})|(?:[-*_]\s*){3,}$)/.test(lines[i]) &&
        !(lines[i].includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        paraLines.push(renderInline(lines[i]));
        i++;
      }
      if (paraLines.length > 0) {
        htmlParts.push(`<p>${paraLines.join("<br />")}</p>`);
      }
    }

    return { html: htmlParts.join("\n"), toc };
  }

  // ========================================================================
  // 2. 界面提示 & 偏好持久化
  // ========================================================================
  function showToast(msg) {
    els.snackbar.textContent = msg;
    els.snackbar.classList.add("show");
    clearTimeout(state.snackbarTimer);
    state.snackbarTimer = setTimeout(() => {
      els.snackbar.classList.remove("show");
    }, 2400);
  }

  function loadPrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_PREFS) || "{}");
      Object.assign(state.prefs, saved);
    } catch {
      // 忽略异常
    }
    applyPrefs();
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify(state.prefs));
    } catch {
      // 忽略存储限制
    }
  }

  function applyPrefs() {
    document.documentElement.setAttribute("data-palette", state.prefs.palette);
    document.documentElement.setAttribute("data-theme", state.prefs.theme);
    document.documentElement.style.setProperty("--editor-font-size", `${state.prefs.fontSize}px`);
    document.body.classList.toggle("font-serif", state.prefs.serif);

    els.fontSizeValue.textContent = `${state.prefs.fontSize}px`;
    els.serifSwitch.classList.toggle("on", state.prefs.serif);
    els.serifSwitch.setAttribute("aria-checked", String(state.prefs.serif));
    syncAutoSaveSwitchVisual();

    const isDark = state.prefs.theme === "dark";
    els.iconSun.style.display = isDark ? "block" : "none";
    els.iconMoon.style.display = isDark ? "none" : "block";

    document.querySelectorAll(".palette-swatch").forEach((btn) => {
      const isActive = btn.dataset.palettePick === state.prefs.palette;
      btn.classList.toggle("active", isActive);
    });

    setViewMode(state.prefs.mode, false);

    els.appShell.classList.toggle("sidebar-collapsed", state.prefs.sidebarCollapsed);
    els.tocPanel.classList.toggle("hidden", !state.prefs.tocOpen);
    if (els.resizerToc) els.resizerToc.classList.toggle("hidden", !state.prefs.tocOpen);
    els.btnToggleToc.classList.toggle("active", state.prefs.tocOpen);
    applyLayoutSizes();
    syncWindowTitleBarColor();
  }

  // 动态同步 Edge/Chrome 独立应用窗口顶部系统标题栏颜色与思绪气泡图标颜色
  function syncWindowTitleBarColor() {
    const cs = getComputedStyle(document.documentElement);
    const bg = cs.getPropertyValue("--md-surface-container-low").trim();
    const primary = cs.getPropertyValue("--md-primary").trim();
    if (els.metaThemeColor && bg) {
      els.metaThemeColor.setAttribute("content", bg);
    }
    if (primary) {
      const link = document.querySelector('link[rel="icon"]');
      if (link) {
        const fillHex = encodeURIComponent(primary);
        link.href = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='18' fill='${fillHex}'/%3E%3Cg fill='%23ffffff'%3E%3Cpath d='M25.5 41.5H43C49.6 41.5 54.5 36.8 54.5 30.8C54.5 25.6 50.6 21.4 45.6 20.6C44.2 14.5 38.8 10.2 32.3 10.2C26.5 10.2 21.4 13.8 19.6 18.8C13.9 19.6 9.6 24.4 9.6 30.1C9.6 36.5 14.8 41.5 21.3 41.5H25.5Z'/%3E%3Ccircle cx='19.8' cy='48.6' r='4.1'/%3E%3Ccircle cx='13' cy='54.2' r='2.5'/%3E%3C/g%3E%3C/svg%3E`;
      }
    }
  }

  function applyLayoutSizes() {
    const sw = Math.min(440, Math.max(180, Number(state.prefs.sidebarWidth) || 268));
    const tw = Math.min(380, Math.max(168, Number(state.prefs.tocWidth) || 232));
    const ratio = Math.min(76, Math.max(24, Number(state.prefs.splitRatio) || 50));

    document.documentElement.style.setProperty("--sidebar-width", `${sw}px`);
    document.documentElement.style.setProperty("--toc-width", `${tw}px`);

    if (state.prefs.mode === "split") {
      els.editorPane.style.flex = `0 0 ${ratio}%`;
      els.previewPane.style.flex = `1 1 ${100 - ratio}%`;
    } else {
      els.editorPane.style.flex = "1 1 100%";
      els.previewPane.style.flex = "1 1 100%";
    }
  }

  function setViewMode(mode, shouldSave = true) {
    state.prefs.mode = mode;
    els.panesContainer.setAttribute("data-mode", mode);
    document.querySelectorAll(".seg-btn").forEach((btn) => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    applyLayoutSizes();
    if (mode !== "read") {
      autoResizeTextarea();
    }
    if (shouldSave) savePrefs();
  }

  // ========================================================================
  // 2.5 独立百步撤销 / 重做引擎 (彻底解决原生 Ctrl+Z 失效问题)
  // ========================================================================
  function getActiveHistory() {
    const doc = state.activeDoc;
    if (!doc) return null;
    let hist = state.historyMap.get(doc.id);
    if (!hist) {
      hist = {
        stack: [{ content: doc.content, selStart: 0, selEnd: 0 }],
        index: 0,
      };
      state.historyMap.set(doc.id, hist);
    }
    return hist;
  }

  function initHistoryForDoc(doc) {
    if (!state.historyMap.has(doc.id)) {
      state.historyMap.set(doc.id, {
        stack: [{ content: doc.content, selStart: 0, selEnd: 0 }],
        index: 0,
      });
    }
    updateHistoryButtons();
  }

  function pushHistorySnapshot() {
    clearTimeout(state.historyTimer);
    const hist = getActiveHistory();
    if (!hist) return;
    const ta = els.editorTextarea;
    const current = {
      content: ta.value,
      selStart: ta.selectionStart,
      selEnd: ta.selectionEnd,
    };
    const top = hist.stack[hist.index];
    if (top && top.content === current.content) {
      top.selStart = current.selStart;
      top.selEnd = current.selEnd;
      updateHistoryButtons();
      return;
    }
    // 如果在撤销后进行了新编辑，截断后面的重做分支
    if (hist.index < hist.stack.length - 1) {
      hist.stack.splice(hist.index + 1);
    }
    hist.stack.push(current);
    if (hist.stack.length > MAX_HISTORY_STEPS) {
      hist.stack.shift();
    }
    hist.index = hist.stack.length - 1;
    updateHistoryButtons();
  }

  function scheduleTypingSnapshot() {
    clearTimeout(state.historyTimer);
    state.historyTimer = setTimeout(() => {
      pushHistorySnapshot();
    }, 360);
  }

  function updateHistoryButtons() {
    const hist = getActiveHistory();
    if (!hist) {
      els.btnUndo.disabled = true;
      els.btnRedo.disabled = true;
      return;
    }
    const ta = els.editorTextarea;
    const hasPendingTyping = hist.stack[hist.index] && hist.stack[hist.index].content !== ta.value;
    els.btnUndo.disabled = !(hist.index > 0 || hasPendingTyping);
    els.btnRedo.disabled = !(hist.index < hist.stack.length - 1);
  }

  function applyHistoryEntry(entry) {
    const ta = els.editorTextarea;
    ta.value = entry.content;
    if (state.prefs.mode !== "read") {
      ta.focus();
      const maxPos = entry.content.length;
      ta.setSelectionRange(Math.min(entry.selStart, maxPos), Math.min(entry.selEnd, maxPos));
    }
    handleEditorInput(true);
    updateHistoryButtons();
  }

  function performUndo() {
    const hist = getActiveHistory();
    if (!hist) return;
    // 若用户刚打完字还没到防抖时间就按 Ctrl+Z，先把当前状态入栈，再回退一步
    const currentText = els.editorTextarea.value;
    if (hist.stack[hist.index] && hist.stack[hist.index].content !== currentText) {
      pushHistorySnapshot();
    }
    if (hist.index <= 0) {
      showToast("已经撤销到最初状态啦");
      updateHistoryButtons();
      return;
    }
    hist.index--;
    applyHistoryEntry(hist.stack[hist.index]);
  }

  function performRedo() {
    const hist = getActiveHistory();
    if (!hist) return;
    if (hist.index >= hist.stack.length - 1) {
      showToast("没有可重做的步骤了");
      updateHistoryButtons();
      return;
    }
    hist.index++;
    applyHistoryEntry(hist.stack[hist.index]);
  }

  // ========================================================================
  // 2.6 游戏存档式 3 槽位版本管理
  // ========================================================================
  function loadSaveSlots() {
    try {
      state.saveSlotsMap = JSON.parse(localStorage.getItem(STORAGE_KEY_SLOTS) || "{}");
    } catch {
      state.saveSlotsMap = {};
    }
  }

  function persistSaveSlots() {
    try {
      localStorage.setItem(STORAGE_KEY_SLOTS, JSON.stringify(state.saveSlotsMap));
    } catch {
      showToast("本地空间不足，存档未能写入");
    }
  }

  function getDocSlotKey() {
    const doc = state.activeDoc;
    if (!doc) return "default";
    return doc.folderPath || doc.id || doc.name;
  }

  function getDocSlots() {
    const key = getDocSlotKey();
    const existing = state.saveSlotsMap[key];
    if (Array.isArray(existing) && existing.length === 3) return existing;
    return [null, null, null];
  }

  function isSameCalendarDay(a, b) {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }

  function formatYmd(d) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function formatHm(d) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  // 左侧列表时间格式：未过当天仅显示 HH:mm，已过当天仅显示 yyyy-mm-dd
  function formatSidebarTime(ts) {
    if (!ts) return "";
    const now = new Date();
    const d = new Date(ts);
    return isSameCalendarDay(now, d) ? formatHm(d) : formatYmd(d);
  }

  // 存档位时间格式：当天显示 HH:mm，跨天显示 yyyy-mm-dd HH:mm
  function formatSlotTime(ts) {
    if (!ts) return "";
    const now = new Date();
    const d = new Date(ts);
    return isSameCalendarDay(now, d) ? formatHm(d) : `${formatYmd(d)} ${formatHm(d)}`;
  }

  // 顶栏相对时长：未过 1h 显示分钟，未过今日显示小时数，超过今日显示天数
  function formatRelativeDurationForSave(ts) {
    if (!ts) return "刚刚";
    const now = new Date();
    const d = new Date(ts);
    const diffMs = Math.max(0, now.getTime() - d.getTime());

    if (isSameCalendarDay(now, d)) {
      const mins = Math.floor(diffMs / 60000);
      if (mins < 1) return "刚刚";
      if (mins < 60) return `${mins} 分钟前`;
      const hours = Math.floor(mins / 60);
      return `${hours} 小时前`;
    }

    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const docDayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const days = Math.max(1, Math.round((todayStart - docDayStart) / 86400000));
    return `${days} 天前`;
  }

  function formatFullChineseTime(ts) {
    if (!ts) return "刚刚";
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function buildDocMetaText(doc) {
    return formatSidebarTime(doc.updatedAt);
  }

  function syncAutoSaveSwitchVisual() {
    if (!els.autoSaveSwitch) return;
    const isEffectivelyOn = Boolean(state.prefs.autoSave && hasDiskLink(state.activeDoc));
    els.autoSaveSwitch.classList.toggle("on", isEffectivelyOn);
  }

  function updateActiveDocMetaInSidebar() {
    const doc = state.activeDoc;
    if (!doc) return;
    const itemEl = els.fileList.querySelector(`[data-doc-id="${CSS.escape(doc.id)}"]`);
    if (!itemEl) return;
    const subEl = itemEl.querySelector(".file-item-sub");
    if (subEl) {
      subEl.textContent = buildDocMetaText(doc);
    }
  }

  function updateSlotBadge() {
    const slots = getDocSlots();
    const count = slots.filter(Boolean).length;
    els.slotCountDot.textContent = count > 0 ? String(count) : "";
    els.slotCountDot.classList.toggle("has-slots", count > 0);
  }

  function renderSaveSlots() {
    const slots = getDocSlots();
    updateSlotBadge();
    els.slotsList.innerHTML = slots
      .map((slot, idx) => {
        const num = idx + 1;
        if (!slot) {
          return `
            <div class="slot-card">
              <div class="slot-row-main">
                <span class="slot-badge">${num}</span>
                <span class="slot-idle-text">空闲</span>
              </div>
              <div class="slot-actions">
                <button class="slot-btn slot-btn-primary" data-slot-action="save" data-slot-idx="${idx}">保存</button>
              </div>
            </div>`;
        }
        const slotName = slot.name || `版本 ${num}`;
        return `
          <div class="slot-card filled">
            <div class="slot-row-main">
              <span class="slot-badge">${num}</span>
              <div class="slot-status-info">
                <span class="slot-title-text" title="${escapeHtml(slotName)}">${escapeHtml(slotName)}</span>
                <span class="slot-time-text">${escapeHtml(formatSlotTime(slot.savedAt))}</span>
              </div>
            </div>
            <div class="slot-actions">
              <button class="slot-btn slot-btn-primary" data-slot-action="load" data-slot-idx="${idx}">恢复</button>
              <button class="slot-btn slot-btn-tonal" data-slot-action="save" data-slot-idx="${idx}">保存</button>
              <button class="slot-btn slot-btn-ghost" data-slot-action="clear" data-slot-idx="${idx}">移除</button>
            </div>
          </div>`;
      })
      .join("");
  }

  async function saveToSlot(slotIdx) {
    const key = getDocSlotKey();
    const slots = getDocSlots().slice();
    const existing = slots[slotIdx];
    const defaultName = (existing && existing.name) || `版本 ${slotIdx + 1}`;
    const chosenName = await showModal({
      title: `保存到档位 ${slotIdx + 1}`,
      desc: "给这个版本起个名字，方便日后识别。",
      input: { value: defaultName, placeholder: `例如：初稿、改完开头` },
      actions: [
        { label: "取消", value: null, variant: "ghost" },
        { label: "确认保存", returnsInput: true, variant: "primary" },
      ],
    });
    if (chosenName === null) return;
    const finalName = chosenName || defaultName;
    const content = els.editorTextarea.value;

    slots[slotIdx] = {
      name: finalName,
      content,
      savedAt: Date.now(),
    };
    state.saveSlotsMap[key] = slots;
    persistSaveSlots();
    renderSaveSlots();
    showToast(`已保存为「${finalName}」`);
  }

  function loadFromSlot(slotIdx) {
    const slots = getDocSlots();
    const slot = slots[slotIdx];
    if (!slot) return;
    // 恢复前先记入撤销栈，手滑也能一键撤回
    pushHistorySnapshot();
    els.editorTextarea.value = slot.content;
    handleEditorInput(true);
    pushHistorySnapshot();
    closeAllPopovers();
    const label = slot.name || `版本 ${slotIdx + 1}`;
    showToast(`已恢复到「${label}」`);
  }

  function clearSlot(slotIdx) {
    const key = getDocSlotKey();
    const slots = getDocSlots().slice();
    const oldName = (slots[slotIdx] && slots[slotIdx].name) || `档位 ${slotIdx + 1}`;
    slots[slotIdx] = null;
    state.saveSlotsMap[key] = slots;
    persistSaveSlots();
    renderSaveSlots();
    showToast(`已移除「${oldName}」`);
  }

  // ========================================================================
  // 2.7 三栏自由拖拽调宽 (Antigravity 同款手感)
  // ========================================================================
  function setupResizers() {
    function startDrag(resizerEl, onMove, onEnd) {
      resizerEl.classList.add("dragging");
      els.appShell.classList.add("is-resizing");

      function handleMove(ev) {
        onMove(ev);
      }

      function handleUp() {
        resizerEl.classList.remove("dragging");
        els.appShell.classList.remove("is-resizing");
        window.removeEventListener("mousemove", handleMove);
        window.removeEventListener("mouseup", handleUp);
        if (onEnd) onEnd();
        savePrefs();
      }

      window.addEventListener("mousemove", handleMove);
      window.addEventListener("mouseup", handleUp);
    }

    // 1. 左侧栏拖拽
    if (els.resizerSidebar) {
      els.resizerSidebar.addEventListener("mousedown", (e) => {
        e.preventDefault();
        const startX = e.clientX;
        const startW = state.prefs.sidebarWidth || 268;
        startDrag(els.resizerSidebar, (ev) => {
          state.prefs.sidebarWidth = Math.min(440, Math.max(180, startW + (ev.clientX - startX)));
          applyLayoutSizes();
        });
      });
      els.resizerSidebar.addEventListener("dblclick", () => {
        state.prefs.sidebarWidth = 268;
        applyLayoutSizes();
        savePrefs();
        showToast("侧栏宽度已恢复默认");
      });
    }

    // 2. 编辑区 / 预览区 中间拖拽
    if (els.resizerSplit) {
      els.resizerSplit.addEventListener("mousedown", (e) => {
        e.preventDefault();
        const rect = els.panesContainer.getBoundingClientRect();
        startDrag(els.resizerSplit, (ev) => {
          const pct = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 100;
          state.prefs.splitRatio = Math.round(Math.min(76, Math.max(24, pct)) * 10) / 10;
          applyLayoutSizes();
        }, () => autoResizeTextarea());
      });
      els.resizerSplit.addEventListener("dblclick", () => {
        state.prefs.splitRatio = 50;
        applyLayoutSizes();
        autoResizeTextarea();
        savePrefs();
        showToast("编辑区与预览区已恢复均分");
      });
    }

    // 3. 右侧大纲拖拽
    if (els.resizerToc) {
      els.resizerToc.addEventListener("mousedown", (e) => {
        e.preventDefault();
        const startX = e.clientX;
        const startW = state.prefs.tocWidth || 232;
        startDrag(els.resizerToc, (ev) => {
          state.prefs.tocWidth = Math.min(380, Math.max(168, startW - (ev.clientX - startX)));
          applyLayoutSizes();
        });
      });
      els.resizerToc.addEventListener("dblclick", () => {
        state.prefs.tocWidth = 232;
        applyLayoutSizes();
        savePrefs();
        showToast("大纲宽度已恢复默认");
      });
    }
  }

  // ========================================================================
  // 3. 实时渲染、统计与大纲更新
  // ========================================================================
  function autoResizeTextarea() {
    const ta = els.editorTextarea;
    ta.style.height = "auto";
    ta.style.height = `${Math.max(ta.scrollHeight + 40, window.innerHeight - 200)}px`;
  }

  function updateStats(text) {
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    const englishWords = (text.replace(/[\u4e00-\u9fa5]/g, " ").match(/[a-zA-Z0-9_]+/g) || []).length;
    const total = chineseChars + englishWords;
    const mins = Math.max(1, Math.ceil(total / 320));
    els.statWords.textContent = `${total} 字`;
    els.statReadTime.textContent = `约 ${mins} 分钟阅读`;
  }

  function renderPreviewAndToc() {
    const text = els.editorTextarea.value;
    const { html, toc } = parseMarkdown(text);
    els.previewContent.innerHTML =
      html || `<p style="color:var(--md-on-surface-muted);opacity:0.7;">这里还是一片空白，开始写下你的第一行灵感吧……</p>`;

    if (toc.length === 0) {
      els.tocList.innerHTML = `<div class="toc-empty">文档中还没有标题。<br/>使用 <code># 标题</code> 即可自动生成可跳转目录。</div>`;
    } else {
      els.tocList.innerHTML = toc
        .map(
          (item) =>
            `<button class="toc-link lvl-${Math.min(item.level, 4)}" data-target="${item.id}" data-line="${item.line}" title="${escapeHtml(item.text)}">${escapeHtml(item.text)}</button>`
        )
        .join("");
    }

    updateStats(text);
  }

  function hasDiskLink(doc) {
    return Boolean(doc && (doc.realPath || doc.handle));
  }

  async function apiPost(url, payload = {}) {
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return resp.json();
  }

  // ========================================================================
  // 2.8 原生质感确认 / 输入弹窗系统 (替代生硬系统弹窗)
  // ========================================================================
  let activeModalResolve = null;

  function closeModal(result = null) {
    els.modalBackdrop.classList.remove("open");
    if (activeModalResolve) {
      const resolve = activeModalResolve;
      activeModalResolve = null;
      resolve(result);
    }
  }

  function showModal({ title, desc = "", input = null, actions = [] }) {
    return new Promise((resolve) => {
      if (activeModalResolve) closeModal(null);
      activeModalResolve = resolve;

      els.modalTitle.textContent = title;
      els.modalDesc.textContent = desc;
      els.modalDesc.style.display = desc ? "block" : "none";

      if (input) {
        els.modalInput.style.display = "block";
        els.modalInput.value = input.value || "";
        els.modalInput.placeholder = input.placeholder || "";
      } else {
        els.modalInput.style.display = "none";
      }

      els.modalActions.innerHTML = "";
      actions.forEach((act) => {
        const btn = document.createElement("button");
        btn.className = `m3-modal-btn ${act.variant || "ghost"}`;
        btn.textContent = act.label;
        btn.addEventListener("click", () => {
          if (act.returnsInput) {
            closeModal(els.modalInput.value.trim());
          } else {
            closeModal(act.value);
          }
        });
        els.modalActions.appendChild(btn);
      });

      els.modalBackdrop.classList.add("open");
      if (input) {
        setTimeout(() => {
          els.modalInput.focus();
          els.modalInput.select();
        }, 40);
      }
    });
  }

  function updateSaveChip() {
    const doc = state.activeDoc;
    if (!doc) return;
    const linked = hasDiskLink(doc);
    syncAutoSaveSwitchVisual();

    if (els.docCreatedAtRow) {
      const createdTs = doc.createdAt || doc.updatedAt || Date.now();
      els.docCreatedAtRow.textContent = `最初创建于 ${formatFullChineseTime(createdTs)}`;
    }

    if (!linked) {
      els.saveStatusText.classList.toggle("unsaved", true);
      els.saveStatusText.textContent = "未保存到本地";
      document.title = `• ${doc.name} — MD工作台`;
      return;
    }

    if (doc.isDirty) {
      els.saveStatusText.classList.add("unsaved");
      els.saveStatusText.textContent = state.prefs.autoSave ? "正在自动保存…" : "有未保存的更改";
    } else {
      els.saveStatusText.classList.remove("unsaved");
      const savedTs = doc.lastSavedAt || doc.updatedAt;
      const ago = formatRelativeDurationForSave(savedTs);
      const prefix = doc.lastSavedAuto || state.prefs.autoSave ? "自动保存于" : "保存于";
      const sep = /^\d/.test(ago) ? " " : "";
      els.saveStatusText.textContent = `${prefix}${sep}${ago}`;
    }

    document.title = `${doc.isDirty ? "• " : ""}${doc.name} — MD工作台`;
  }

  // ========================================================================
  // 4. 虚拟分组、本地草稿管理 & 文件系统读写
  // ========================================================================
  function loadVirtualFolders() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_VFOLDERS) || "[]");
      if (Array.isArray(saved)) {
        state.virtualFolders = saved;
      }
    } catch {
      state.virtualFolders = [];
    }
  }

  function persistVirtualFolders() {
    try {
      localStorage.setItem(STORAGE_KEY_VFOLDERS, JSON.stringify(state.virtualFolders));
    } catch {
      // 忽略超限
    }
  }

  function persistDraftsToLocalStorage() {
    const serializable = state.drafts.map((d) => ({
      id: d.id,
      name: d.name,
      content: d.content,
      createdAt: d.createdAt || d.updatedAt || Date.now(),
      updatedAt: d.updatedAt,
      lastSavedAt: d.lastSavedAt || null,
      realPath: d.realPath || null,
      virtualFolderId: d.virtualFolderId || null,
    }));
    try {
      localStorage.setItem(STORAGE_KEY_DOCS, JSON.stringify(serializable));
    } catch {
      // 忽略超限
    }
  }

  async function flushBeforeSwitch() {
    clearTimeout(state.autoSaveTimer);
    const doc = state.activeDoc;
    if (!doc) return;
    doc.content = els.editorTextarea.value;
    if (!doc.isFromFolder) {
      persistDraftsToLocalStorage();
    }
    if (hasDiskLink(doc) && doc.isDirty && state.prefs.autoSave) {
      await saveCurrentDoc(false, true, true);
    }
  }

  function loadInitialDocs() {
    loadVirtualFolders();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_DOCS) || "[]");
      if (Array.isArray(saved) && saved.length > 0) {
        const validFolderIds = new Set(state.virtualFolders.map((f) => f.id));
        state.drafts = saved.map((d) => ({
          ...d,
          createdAt: d.createdAt || d.updatedAt || Date.now(),
          lastSavedAt: d.lastSavedAt || (d.realPath ? d.updatedAt : null),
          lastSavedAuto: Boolean(d.realPath && state.prefs.autoSave),
          realPath: d.realPath || null,
          virtualFolderId:
            d.virtualFolderId && validFolderIds.has(d.virtualFolderId)
              ? d.virtualFolderId
              : null,
          handle: null,
          isDirty: false,
          isFromFolder: false,
        }));
      }
    } catch {
      state.drafts = [];
    }

    if (state.drafts.length === 0) {
      const now = Date.now();
      state.drafts.push({
        id: "builtin-guide",
        name: "MD工作台排版示范指南.md",
        content: WELCOME_MARKDOWN,
        createdAt: now,
        updatedAt: now,
        lastSavedAt: null,
        lastSavedAuto: false,
        realPath: null,
        virtualFolderId: null,
        handle: null,
        isDirty: false,
        isFromFolder: false,
      });
      persistDraftsToLocalStorage();
    }

    openDocObject(state.drafts[0]);
    renderFileList();
  }

  function openDocObject(doc) {
    state.activeDoc = doc;
    els.docTitleInput.value = doc.name;
    els.docTitleInput.readOnly = Boolean(doc.isFromFolder || doc.realPath);
    els.docTitleInput.title =
      doc.isFromFolder || doc.realPath
        ? "已关联本地硬盘文件，文件名与硬盘保持一致"
        : "点击可修改文稿名称";
    els.editorTextarea.value = doc.content;
    initHistoryForDoc(doc);
    updateSlotBadge();
    autoResizeTextarea();
    renderPreviewAndToc();
    updateSaveChip();
    renderFileList();
    els.editorPane.scrollTop = 0;
    els.previewPane.scrollTop = 0;
  }

  async function createNewDoc() {
    await flushBeforeSwitch();
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const defaultName = `灵感笔记-${now.getMonth() + 1}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.md`;
    const initContent = `# 未命名灵感\n\n`;

    // 如果当前打开着本地真实目录（本地桥接模式）
    if (state.folderRealPath && state.hasLocalBridge) {
      const targetPath = `${state.folderRealPath}\\${defaultName}`;
      const res = await apiPost("/api/write-file", { path: targetPath, content: initContent });
      if (res.ok) {
        await scanFolderFiles();
        const created = state.folderFiles.find((f) => f.path === res.path || f.name === defaultName);
        if (created) await openFolderFile(created);
        if (state.prefs.mode === "read") setViewMode("split");
        els.editorTextarea.focus();
        els.editorTextarea.setSelectionRange(initContent.length, initContent.length);
        showToast(`已在目录中新建「${defaultName}」`);
        return;
      }
    }

    // 如果当前正打开着浏览器 FileSystem 文件夹
    if (state.folderHandle) {
      try {
        const fileHandle = await state.folderHandle.getFileHandle(defaultName, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(initContent);
        await writable.close();
        await scanFolderFiles();
        const createdItem = state.folderFiles.find((f) => f.relativePath === defaultName);
        if (createdItem) {
          await openFolderFile(createdItem);
        }
        if (state.prefs.mode === "read") setViewMode("split");
        els.editorTextarea.focus();
        els.editorTextarea.setSelectionRange(initContent.length, initContent.length);
        showToast(`已在目录中新建「${defaultName}」`);
        return;
      } catch {
        state.folderHandle = null;
        state.folderRealPath = "";
        state.folderFiles = [];
      }
    }

    const nowTs = Date.now();
    const newDoc = {
      id: "draft-" + nowTs,
      name: defaultName,
      content: initContent,
      createdAt: nowTs,
      updatedAt: nowTs,
      lastSavedAt: null,
      lastSavedAuto: false,
      realPath: null,
      virtualFolderId: null,
      handle: null,
      isDirty: false,
      isFromFolder: false,
    };
    state.drafts.unshift(newDoc);
    persistDraftsToLocalStorage();
    openDocObject(newDoc);
    if (state.prefs.mode === "read") {
      setViewMode("split");
    }
    els.editorTextarea.focus();
    els.editorTextarea.setSelectionRange(newDoc.content.length, newDoc.content.length);
    showToast("已新建文稿，请先保存到本地硬盘后再开启自动保存");
  }

  async function createVirtualFolder() {
    const name = await showModal({
      title: "新建虚拟分组",
      desc: "虚拟分组只在左侧栏可视化归类，绝不会改动电脑硬盘里的真实存储路径。",
      input: { placeholder: "输入分组名称，例如：世界观设定、工作笔记" },
      actions: [
        { label: "取消", value: null, variant: "ghost" },
        { label: "创建分组", returnsInput: true, variant: "primary" },
      ],
    });
    if (!name) return;
    const folder = {
      id: "vf-" + Date.now(),
      name,
      collapsed: false,
    };
    state.virtualFolders.push(folder);
    persistVirtualFolders();
    renderFileList();
    showToast(`已创建分组「${name}」，把文件拖进去就能归类！`);
  }

  async function renameVirtualFolder(folder) {
    const nextName = await showModal({
      title: "重命名分组",
      desc: "仅修改分组显示名称，不影响硬盘原文件。",
      input: { value: folder.name, placeholder: "输入新的分组名称" },
      actions: [
        { label: "取消", value: null, variant: "ghost" },
        { label: "保存名称", returnsInput: true, variant: "primary" },
      ],
    });
    if (!nextName || nextName === folder.name) return;
    folder.name = nextName;
    persistVirtualFolders();
    renderFileList();
    showToast(`分组已重命名为「${nextName}」`);
  }

  async function deleteVirtualFolder(folder) {
    const ok = await showModal({
      title: `解散分组「${folder.name}」？`,
      desc: "解散后，里面的文稿会全部安全移回外层列表，不会删除任何文件。",
      actions: [
        { label: "取消", value: false, variant: "ghost" },
        { label: "确认解散", value: true, variant: "danger" },
      ],
    });
    if (!ok) return;
    state.drafts.forEach((d) => {
      if (d.virtualFolderId === folder.id) d.virtualFolderId = null;
    });
    state.virtualFolders = state.virtualFolders.filter((f) => f.id !== folder.id);
    persistVirtualFolders();
    persistDraftsToLocalStorage();
    renderFileList();
    showToast(`已解散分组「${folder.name}」`);
  }

  function clearSidebarDragClasses() {
    els.fileList.classList.remove("dragging-grouped-doc");
    els.fileList
      .querySelectorAll(".is-dragging, .drop-before, .drop-after, .drop-target-folder, .drag-over")
      .forEach((el) => {
        el.classList.remove(
          "is-dragging",
          "drop-before",
          "drop-after",
          "drop-target-folder",
          "drag-over"
        );
      });
  }

  function moveDocRelative(draggedId, targetId, position) {
    if (draggedId === targetId) return;
    const fromIdx = state.drafts.findIndex((d) => d.id === draggedId);
    const targetDoc = state.drafts.find((d) => d.id === targetId);
    if (fromIdx === -1 || !targetDoc) return;

    const [moved] = state.drafts.splice(fromIdx, 1);
    moved.virtualFolderId = targetDoc.virtualFolderId || null;

    let toIdx = state.drafts.findIndex((d) => d.id === targetId);
    if (position === "after") toIdx += 1;
    state.drafts.splice(toIdx, 0, moved);
    persistDraftsToLocalStorage();
    renderFileList();
  }

  function moveDocIntoFolder(draggedId, folderId) {
    const idx = state.drafts.findIndex((d) => d.id === draggedId);
    if (idx === -1) return;
    const [moved] = state.drafts.splice(idx, 1);
    moved.virtualFolderId = folderId || null;
    state.drafts.push(moved);
    if (folderId) {
      const folder = state.virtualFolders.find((f) => f.id === folderId);
      if (folder) folder.collapsed = false;
      persistVirtualFolders();
    }
    persistDraftsToLocalStorage();
    renderFileList();
  }

  function moveFolderRelative(draggedFolderId, targetFolderId, position) {
    if (draggedFolderId === targetFolderId) return;
    const fromIdx = state.virtualFolders.findIndex((f) => f.id === draggedFolderId);
    if (fromIdx === -1) return;
    const [moved] = state.virtualFolders.splice(fromIdx, 1);
    let toIdx = state.virtualFolders.findIndex((f) => f.id === targetFolderId);
    if (position === "after") toIdx += 1;
    state.virtualFolders.splice(toIdx, 0, moved);
    persistVirtualFolders();
    renderFileList();
  }

  function createDocListItemElement(doc) {
    const isActive = state.activeDoc && state.activeDoc.id === doc.id;
    const btn = document.createElement("div");
    btn.className = `file-item${isActive ? " active" : ""}`;
    btn.setAttribute("role", "button");
    btn.setAttribute("tabindex", "0");
    btn.setAttribute("draggable", "true");
    btn.dataset.docId = doc.id;
    const timeTooltip = `最后修改于 ${formatFullChineseTime(doc.updatedAt)}`;
    btn.title = doc.realPath
      ? `${doc.name}\n${timeTooltip}\n位置：${doc.realPath}`
      : `${doc.name}\n${timeTooltip}`;
    btn.innerHTML = `
      <svg class="file-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
      </svg>
      <div class="file-item-info">
        <span class="file-item-name">${escapeHtml(doc.name)}</span>
        <span class="file-item-sub">${escapeHtml(buildDocMetaText(doc))}</span>
      </div>
      <button class="file-item-delete" title="从列表移出（不删除原文件）" aria-label="移出文稿">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M18 6 6 18M6 6l12 12"/>
        </svg>
      </button>
    `;

    btn.addEventListener("click", async (e) => {
      if (e.target.closest(".file-item-delete")) return;
      await flushBeforeSwitch();
      // 若已关联真实路径且本地桥接可用，顺手读取硬盘最新内容（防止外部 Agent 改过文件未同步）
      if (doc.realPath && state.hasLocalBridge && !doc.isDirty) {
        try {
          const fresh = await apiPost("/api/read-file", { path: doc.realPath });
          if (fresh.ok) {
            doc.content = fresh.content;
            doc.name = fresh.name;
          }
        } catch {
          // 读取失败则继续显示已缓存内容
        }
      }
      openDocObject(doc);
    });

    // 从列表移出 — 带确认弹窗！
    btn.querySelector(".file-item-delete").addEventListener("click", async (e) => {
      e.stopPropagation();
      if (state.drafts.length <= 1) {
        showToast("至少保留一篇文稿哦");
        return;
      }
      const confirmed = await showModal({
        title: "移出文档列表？",
        desc: `确定把「${doc.name}」从左侧列表移出吗？（仅从工作台列表移出，绝不会删除你硬盘里的原文件）`,
        actions: [
          { label: "取消", value: false, variant: "ghost" },
          { label: "确认移出", value: true, variant: "danger" },
        ],
      });
      if (!confirmed) return;

      state.drafts = state.drafts.filter((d) => d.id !== doc.id);
      persistDraftsToLocalStorage();
      if (state.activeDoc && state.activeDoc.id === doc.id) {
        openDocObject(state.drafts[0]);
      } else {
        renderFileList();
      }
      showToast(`已从列表移出「${doc.name}」`);
    });

    // 拖拽开始 / 过程 / 放置（支持改排序 & 拖入拖出虚拟分组）
    btn.addEventListener("dragstart", (e) => {
      e.stopPropagation();
      state.dragItem = { type: "doc", id: doc.id };
      btn.classList.add("is-dragging");
      if (doc.virtualFolderId) {
        els.fileList.classList.add("dragging-grouped-doc");
      }
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("application/x-tmd-item", JSON.stringify(state.dragItem));
    });

    btn.addEventListener("dragend", () => {
      state.dragItem = null;
      clearSidebarDragClasses();
    });

    btn.addEventListener("dragover", (e) => {
      if (!state.dragItem || state.dragItem.type !== "doc" || state.dragItem.id === doc.id) return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = "move";
      const rect = btn.getBoundingClientRect();
      const isBefore = e.clientY < rect.top + rect.height / 2;
      btn.classList.toggle("drop-before", isBefore);
      btn.classList.toggle("drop-after", !isBefore);
    });

    btn.addEventListener("dragleave", () => {
      btn.classList.remove("drop-before", "drop-after");
    });

    btn.addEventListener("drop", (e) => {
      if (!state.dragItem || state.dragItem.type !== "doc") return;
      e.preventDefault();
      e.stopPropagation();
      const rect = btn.getBoundingClientRect();
      const pos = e.clientY < rect.top + rect.height / 2 ? "before" : "after";
      const draggedId = state.dragItem.id;
      state.dragItem = null;
      clearSidebarDragClasses();
      moveDocRelative(draggedId, doc.id, pos);
    });

    return btn;
  }

  function renderFileList() {
    const q = state.searchQuery.trim().toLowerCase();
    const container = els.fileList;
    container.innerHTML = "";

    // 如果打开了本地真实目录
    if (state.folderHandle || state.folderRealPath) {
      els.sidebarSectionTitle.textContent = `目录：${state.folderName}`;
      els.btnNewVFolder.style.display = "none";
      els.btnRefreshFolder.style.display = "inline-block";
      els.btnExitFolder.style.display = "inline-block";

      const filtered = state.folderFiles.filter((f) =>
        f.relativePath.toLowerCase().includes(q)
      );

      if (filtered.length === 0) {
        container.innerHTML = `<div class="empty-list-hint">这个目录下没有找到匹配的 Markdown 文档。<br/>点上方「新建文稿」可直接在这里创建！</div>`;
        return;
      }

      const groups = new Map();
      filtered.forEach((f) => {
        const parts = f.relativePath.split("/");
        const groupName = parts.length > 1 ? parts.slice(0, -1).join(" / ") : "";
        if (!groups.has(groupName)) groups.set(groupName, []);
        groups.get(groupName).push(f);
      });

      for (const [groupName, items] of groups.entries()) {
        if (groupName) {
          const head = document.createElement("div");
          head.className = "folder-group-title";
          head.textContent = groupName;
          container.appendChild(head);
        }
        items.forEach((item) => {
          const isActive = state.activeDoc && state.activeDoc.id === item.id;
          const btn = document.createElement("button");
          btn.className = `file-item${isActive ? " active" : ""}`;
          btn.dataset.docId = item.id;
          const subLine = item.mtime ? formatSidebarTime(item.mtime) : "";
          btn.innerHTML = `
            <svg class="file-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            <div class="file-item-info">
              <span class="file-item-name">${escapeHtml(item.name)}</span>
              ${subLine ? `<span class="file-item-sub">${escapeHtml(subLine)}</span>` : ""}
            </div>
          `;
          btn.addEventListener("click", () => openFolderFile(item));
          container.appendChild(btn);
        });
      }
      return;
    }

    // 默认模式：本地文稿 + 自由虚拟分组 + 拖拽排序
    els.sidebarSectionTitle.textContent = "本地文稿";
    els.btnNewVFolder.style.display = "inline-block";
    els.btnRefreshFolder.style.display = "none";
    els.btnExitFolder.style.display = "none";

    const filteredDrafts = state.drafts.filter((d) =>
      d.name.toLowerCase().includes(q)
    );

    if (filteredDrafts.length === 0 && state.virtualFolders.length === 0) {
      container.innerHTML = `<div class="empty-list-hint">没有找到匹配的文稿。<br/>点击上方「新建文稿」或把本地 <code>.md</code> 拖进来吧。</div>`;
      return;
    }

    // 1. 渲染虚拟分组文件夹
    state.virtualFolders.forEach((folder) => {
      const folderDocs = filteredDrafts.filter((d) => d.virtualFolderId === folder.id);
      // 搜索时只显示有命中或名称匹配的分组
      if (q && folderDocs.length === 0 && !folder.name.toLowerCase().includes(q)) return;

      const card = document.createElement("div");
      card.className = `vfolder-card${folder.collapsed && !q ? " collapsed" : ""}`;
      card.dataset.vfolderId = folder.id;
      card.setAttribute("draggable", "true");

      card.innerHTML = `
        <div class="vfolder-head" title="点击展开/收起；可把文稿拖进这里归类">
          <svg class="vfolder-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
          <svg class="vfolder-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>
          </svg>
          <span class="vfolder-name">${escapeHtml(folder.name)}</span>
          <span class="vfolder-count">${folderDocs.length}</span>
          <div class="vfolder-actions">
            <button class="vfolder-action-btn" data-vf-act="rename" title="重命名分组" aria-label="重命名分组">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
              </svg>
            </button>
            <button class="vfolder-action-btn danger" data-vf-act="delete" title="解散分组（不删文件）" aria-label="解散分组">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                <path d="M18 6 6 18M6 6l12 12"/>
              </svg>
            </button>
          </div>
        </div>
        <div class="vfolder-body"></div>
      `;

      const headEl = card.querySelector(".vfolder-head");
      const bodyEl = card.querySelector(".vfolder-body");

      headEl.addEventListener("click", (e) => {
        if (e.target.closest(".vfolder-action-btn")) return;
        folder.collapsed = !folder.collapsed;
        persistVirtualFolders();
        card.classList.toggle("collapsed", folder.collapsed);
      });

      card.querySelector('[data-vf-act="rename"]').addEventListener("click", (e) => {
        e.stopPropagation();
        renameVirtualFolder(folder);
      });

      card.querySelector('[data-vf-act="delete"]').addEventListener("click", (e) => {
        e.stopPropagation();
        deleteVirtualFolder(folder);
      });

      // 分组支持拖入文稿 + 拖动分组本身排序
      card.addEventListener("dragstart", (e) => {
        if (e.target.closest(".file-item")) return;
        e.stopPropagation();
        state.dragItem = { type: "folder", id: folder.id };
        card.classList.add("is-dragging");
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("application/x-tmd-item", JSON.stringify(state.dragItem));
      });

      card.addEventListener("dragend", () => {
        state.dragItem = null;
        clearSidebarDragClasses();
      });

      card.addEventListener("dragover", (e) => {
        if (!state.dragItem) return;
        if (state.dragItem.type === "doc") {
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = "move";
          card.classList.add("drop-target-folder");
        } else if (state.dragItem.type === "folder" && state.dragItem.id !== folder.id) {
          e.preventDefault();
          e.stopPropagation();
          const rect = card.getBoundingClientRect();
          const isBefore = e.clientY < rect.top + rect.height / 2;
          card.classList.toggle("drop-before", isBefore);
          card.classList.toggle("drop-after", !isBefore);
        }
      });

      card.addEventListener("dragleave", (e) => {
        if (!card.contains(e.relatedTarget)) {
          card.classList.remove("drop-target-folder", "drop-before", "drop-after");
        }
      });

      card.addEventListener("drop", (e) => {
        if (!state.dragItem) return;
        e.preventDefault();
        e.stopPropagation();
        const item = state.dragItem;
        state.dragItem = null;
        clearSidebarDragClasses();

        if (item.type === "doc") {
          moveDocIntoFolder(item.id, folder.id);
        } else if (item.type === "folder") {
          const rect = card.getBoundingClientRect();
          const pos = e.clientY < rect.top + rect.height / 2 ? "before" : "after";
          moveFolderRelative(item.id, folder.id, pos);
        }
      });

      if (folderDocs.length === 0) {
        const emptyHint = document.createElement("div");
        emptyHint.className = "vfolder-empty-drop";
        emptyHint.textContent = "拖动文稿到这里归类";
        bodyEl.appendChild(emptyHint);
      } else {
        folderDocs.forEach((doc) => bodyEl.appendChild(createDocListItemElement(doc)));
      }

      container.appendChild(card);
    });

    // 2. 渲染未分组的外层文稿
    const ungrouped = filteredDrafts.filter((d) => !d.virtualFolderId);
    ungrouped.forEach((doc) => container.appendChild(createDocListItemElement(doc)));

    // 3. 专门的「移出分组」接收区（拖动分组内文稿时平滑显现）
    const rootDrop = document.createElement("div");
    rootDrop.className = "root-drop-zone";
    rootDrop.textContent = "松手即可移出分组，放回外层列表";
    rootDrop.addEventListener("dragover", (e) => {
      if (!state.dragItem || state.dragItem.type !== "doc") return;
      e.preventDefault();
      e.stopPropagation();
      rootDrop.classList.add("drag-over");
    });
    rootDrop.addEventListener("dragleave", () => {
      rootDrop.classList.remove("drag-over");
    });
    rootDrop.addEventListener("drop", (e) => {
      if (!state.dragItem || state.dragItem.type !== "doc") return;
      e.preventDefault();
      e.stopPropagation();
      const draggedId = state.dragItem.id;
      state.dragItem = null;
      clearSidebarDragClasses();
      moveDocIntoFolder(draggedId, null);
    });
    container.appendChild(rootDrop);
  }

  function expandVirtualFolderOfDoc(doc) {
    if (!doc || !doc.virtualFolderId) return;
    const folder = state.virtualFolders.find((f) => f.id === doc.virtualFolderId);
    if (folder && folder.collapsed) {
      folder.collapsed = false;
      persistVirtualFolders();
    }
  }

  async function openLocalFile() {
    await flushBeforeSwitch();
    // 优先通过本地桥接弹出原生 Windows 文件窗，可永久记住真实绝对路径并精准去重
    if (state.hasLocalBridge) {
      try {
        const res = await apiPost("/api/pick-file");
        if (res.canceled) return;
        if (!res.ok) {
          showToast(res.error || "打开文件失败");
          return;
        }
        state.folderHandle = null;
        state.folderRealPath = "";
        state.folderFiles = [];

        const targetLower = (res.path || "").toLowerCase();
        // 1) 按真实路径精确匹配（不同文件夹同名文件不会冲突）
        // 2) 若没有路径匹配，则检查是否存在旧版本留下的同名无路径条目，自动升级关联而不重复添加
        const existing =
          state.drafts.find((d) => d.realPath && d.realPath.toLowerCase() === targetLower) ||
          state.drafts.find((d) => !d.realPath && d.name === res.name);

        if (existing) {
          const wasAlreadyLinked = Boolean(existing.realPath);
          if (!existing.isDirty) {
            existing.content = res.content;
            existing.updatedAt = res.mtime || existing.updatedAt || Date.now();
          }
          existing.createdAt = res.ctime || existing.createdAt || existing.updatedAt;
          existing.lastSavedAt = res.mtime || existing.lastSavedAt || Date.now();
          existing.name = res.name;
          existing.realPath = res.path;
          expandVirtualFolderOfDoc(existing);
          persistDraftsToLocalStorage();
          openDocObject(existing);
          showToast(
            wasAlreadyLinked
              ? `「${res.name}」已在列表中，已为你直接切换并同步最新内容`
              : `已关联本地文件「${res.name}」`
          );
        } else {
          const doc = {
            id: "file-" + Date.now(),
            name: res.name,
            content: res.content,
            createdAt: res.ctime || res.mtime || Date.now(),
            updatedAt: res.mtime || Date.now(),
            lastSavedAt: res.mtime || Date.now(),
            lastSavedAuto: false,
            realPath: res.path,
            virtualFolderId: null,
            handle: null,
            isDirty: false,
            isFromFolder: false,
          };
          state.drafts.unshift(doc);
          persistDraftsToLocalStorage();
          openDocObject(doc);
          showToast(`已打开「${res.name}」`);
        }
        return;
      } catch {
        // 桥接异常时自动降级
      }
    }

    if (hasFileSystemAPI) {
      try {
        const [handle] = await window.showOpenFilePicker({
          types: [
            {
              description: "Markdown 文档",
              accept: { "text/markdown": [".md", ".markdown", ".txt"] },
            },
          ],
          multiple: false,
        });
        await loadFromFileHandle(handle);
      } catch (err) {
        if (err && err.name !== "AbortError") {
          showToast("打开文件失败，请重试");
        }
      }
    } else {
      els.fallbackFileInput.click();
    }
  }

  async function loadFromFileHandle(handle) {
    const file = await handle.getFile();
    const content = await file.text();
    state.folderHandle = null;
    state.folderRealPath = "";
    state.folderFiles = [];

    let existing = null;
    for (const d of state.drafts) {
      if (d.handle && typeof d.handle.isSameEntry === "function") {
        try {
          if (await d.handle.isSameEntry(handle)) {
            existing = d;
            break;
          }
        } catch {
          // 忽略句柄失效
        }
      }
    }
    if (!existing) {
      existing = state.drafts.find((d) => !d.realPath && d.name === file.name) || null;
    }

    if (existing) {
      if (!existing.isDirty) {
        existing.content = content;
        existing.updatedAt = file.lastModified || Date.now();
      }
      existing.handle = handle;
      expandVirtualFolderOfDoc(existing);
      persistDraftsToLocalStorage();
      openDocObject(existing);
      showToast(`「${file.name}」已在列表中，已为你直接切换`);
    } else {
      const doc = {
        id: "file-" + Date.now(),
        name: file.name,
        content,
        updatedAt: file.lastModified || Date.now(),
        realPath: null,
        virtualFolderId: null,
        handle,
        isDirty: false,
        isFromFolder: false,
      };
      state.drafts.unshift(doc);
      persistDraftsToLocalStorage();
      openDocObject(doc);
      showToast(`已打开「${file.name}」`);
    }
  }

  async function openLocalFolder() {
    await flushBeforeSwitch();
    if (state.hasLocalBridge) {
      try {
        const res = await apiPost("/api/pick-folder");
        if (res.canceled) return;
        if (!res.ok) {
          showToast(res.error || "无法读取所选目录");
          return;
        }
        state.folderHandle = null;
        state.folderRealPath = res.folderPath;
        state.folderName = res.folderName;
        state.folderFiles = (res.files || []).map((f) => ({
          id: "folder-" + f.path,
          name: f.name,
          relativePath: f.relativePath,
          path: f.path,
          mtime: f.mtime || 0,
          handle: null,
        }));
        renderFileList();
        showToast(`已载入目录「${res.folderName}」，共 ${state.folderFiles.length} 篇文档`);
        if (state.folderFiles.length > 0) {
          await openFolderFile(state.folderFiles[0]);
        }
        return;
      } catch {
        // 降级到浏览器目录选择器
      }
    }

    if (!hasFileSystemAPI || typeof window.showDirectoryPicker !== "function") {
      showToast("请双击「MD工作台.vbs」启动以使用本地目录直连功能");
      return;
    }
    try {
      const dirHandle = await window.showDirectoryPicker({ mode: "readwrite" });
      state.folderRealPath = "";
      state.folderHandle = dirHandle;
      state.folderName = dirHandle.name;
      await scanFolderFiles();
      showToast(`已载入目录「${dirHandle.name}」，共 ${state.folderFiles.length} 篇文档`);
      if (state.folderFiles.length > 0) {
        await openFolderFile(state.folderFiles[0]);
      }
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("无法读取所选目录");
      }
    }
  }

  async function scanFolderFiles() {
    if (state.folderRealPath && state.hasLocalBridge) {
      const res = await apiPost("/api/scan-folder", { folderPath: state.folderRealPath });
      if (res.ok) {
        state.folderFiles = (res.files || []).map((f) => ({
          id: "folder-" + f.path,
          name: f.name,
          relativePath: f.relativePath,
          path: f.path,
          mtime: f.mtime || 0,
          handle: null,
        }));
        renderFileList();
      }
      return;
    }
    if (!state.folderHandle) return;
    const found = [];

    async function walk(dirHandle, prefix, depth) {
      if (depth > 4) return;
      for await (const [name, entry] of dirHandle.entries()) {
        if (name.startsWith(".") || name === "node_modules") continue;
        const relPath = prefix ? `${prefix}/${name}` : name;
        if (entry.kind === "file" && /\.(md|markdown|txt)$/i.test(name)) {
          found.push({
            id: "folder-" + relPath,
            name,
            relativePath: relPath,
            handle: entry,
          });
        } else if (entry.kind === "directory") {
          await walk(entry, relPath, depth + 1);
        }
      }
    }

    await walk(state.folderHandle, "", 0);
    found.sort((a, b) => a.relativePath.localeCompare(b.relativePath, "zh-CN"));
    state.folderFiles = found;
    renderFileList();
  }

  async function openFolderFile(item) {
    await flushBeforeSwitch();
    try {
      if (item.path && state.hasLocalBridge) {
        const res = await apiPost("/api/read-file", { path: item.path });
        if (!res.ok) {
          showToast(res.error || "读取文件失败");
          return;
        }
        const doc = {
          id: item.id,
          name: res.name,
          content: res.content,
          createdAt: res.ctime || res.mtime || Date.now(),
          updatedAt: res.mtime || Date.now(),
          lastSavedAt: res.mtime || Date.now(),
          lastSavedAuto: false,
          realPath: res.path,
          handle: null,
          folderPath: `${state.folderName}/${item.relativePath}`,
          isDirty: false,
          isFromFolder: true,
        };
        openDocObject(doc);
        return;
      }

      const file = await item.handle.getFile();
      const content = await file.text();
      const doc = {
        id: item.id,
        name: item.name,
        content,
        createdAt: file.lastModified || Date.now(),
        updatedAt: file.lastModified || Date.now(),
        lastSavedAt: file.lastModified || Date.now(),
        lastSavedAuto: false,
        realPath: null,
        handle: item.handle,
        folderPath: `${state.folderName}/${item.relativePath}`,
        isDirty: false,
        isFromFolder: true,
      };
      openDocObject(doc);
    } catch {
      showToast("读取这篇文件失败，可能已被移动");
    }
  }

  async function saveCurrentDoc(forceSaveAs = false, silent = false, isAutoSave = false) {
    const doc = state.activeDoc;
    if (!doc) return false;
    const nowTs = Date.now();
    doc.content = els.editorTextarea.value;
    doc.updatedAt = nowTs;

    // 1. 本地桥接直接原地覆盖写回真实路径（普通保存）
    if (state.hasLocalBridge && doc.realPath && !forceSaveAs) {
      try {
        const res = await apiPost("/api/write-file", {
          path: doc.realPath,
          content: doc.content,
        });
        if (res.ok) {
          doc.isDirty = false;
          doc.lastSavedAt = nowTs;
          doc.lastSavedAuto = Boolean(isAutoSave);
          if (!doc.isFromFolder) persistDraftsToLocalStorage();
          updateSaveChip();
          updateActiveDocMetaInSidebar();
          if (!silent) showToast(`已覆盖保存「${doc.name}」`);
          return true;
        }
      } catch {
        // 降级
      }
    }

    // 2. 浏览器 FileSystemFileHandle 原地覆盖写回
    if (doc.handle && !forceSaveAs) {
      try {
        const writable = await doc.handle.createWritable();
        await writable.write(doc.content);
        await writable.close();
        doc.isDirty = false;
        doc.lastSavedAt = nowTs;
        doc.lastSavedAuto = Boolean(isAutoSave);
        if (!doc.isFromFolder) persistDraftsToLocalStorage();
        updateSaveChip();
        updateActiveDocMetaInSidebar();
        if (!silent) showToast(`已覆盖保存「${doc.name}」`);
        return true;
      } catch (err) {
        if (err && err.name === "AbortError") return false;
      }
    }

    // 3. 本地桥接弹出原生 Windows 保存/另存为对话框并永久记住路径
    if (state.hasLocalBridge) {
      try {
        const res = await apiPost("/api/save-as", {
          suggestedName: ensureMdExt(doc.name),
          content: doc.content,
        });
        if (res.canceled) return false;
        if (res.ok) {
          doc.realPath = res.path;
          doc.name = res.name;
          doc.isDirty = false;
          doc.lastSavedAt = nowTs;
          doc.lastSavedAuto = false;
          if (!doc.createdAt) doc.createdAt = nowTs;
          els.docTitleInput.value = doc.name;
          els.docTitleInput.readOnly = true;
          if (!doc.isFromFolder) persistDraftsToLocalStorage();
          updateSaveChip();
          renderFileList();
          showToast(forceSaveAs ? `已另存为「${doc.name}」` : `已保存到本地：「${doc.name}」`);
          return true;
        }
      } catch {
        // 降级
      }
    }

    // 4. 浏览器原生保存/另存为对话框
    if (hasFileSystemAPI && typeof window.showSaveFilePicker === "function") {
      try {
        const newHandle = await window.showSaveFilePicker({
          suggestedName: ensureMdExt(doc.name),
          types: [
            {
              description: "Markdown 文档",
              accept: { "text/markdown": [".md"] },
            },
          ],
        });
        const writable = await newHandle.createWritable();
        await writable.write(doc.content);
        await writable.close();
        doc.handle = newHandle;
        doc.name = newHandle.name;
        doc.isDirty = false;
        doc.lastSavedAt = nowTs;
        doc.lastSavedAuto = false;
        if (!doc.createdAt) doc.createdAt = nowTs;
        els.docTitleInput.value = doc.name;
        persistDraftsToLocalStorage();
        updateSaveChip();
        renderFileList();
        showToast(forceSaveAs ? `已另存为「${doc.name}」` : `已保存到本地：「${doc.name}」`);
        return true;
      } catch (err) {
        if (err && err.name === "AbortError") return false;
      }
    }

    downloadBlob(doc.content, ensureMdExt(doc.name), "text/markdown;charset=utf-8");
    doc.isDirty = false;
    doc.lastSavedAt = nowTs;
    doc.lastSavedAuto = false;
    persistDraftsToLocalStorage();
    updateSaveChip();
    showToast(`已导出保存「${ensureMdExt(doc.name)}」`);
    return true;
  }

  // 一键复制当前文件真实路径（方便发给本机 Agent）
  async function copyCurrentFilePath() {
    const doc = state.activeDoc;
    if (!doc) return;

    if (!doc.realPath) {
      const choice = await showModal({
        title: "尚未记录该文件的本机路径",
        desc: "这篇文稿目前是草稿，或是在升级前打开的旧记录。保存一次到本地硬盘（或重新选择原文件关联），就会永久记住真实路径并立刻为你复制！",
        actions: [
          { label: "取消", value: "cancel", variant: "ghost" },
          { label: "重新打开关联", value: "reopen", variant: "tonal" },
          { label: "另存为并复制路径", value: "save", variant: "primary" },
        ],
      });
      if (choice === "save") {
        const saved = await saveCurrentDoc(true, false);
        if (!saved || !state.activeDoc || !state.activeDoc.realPath) return;
      } else if (choice === "reopen") {
        await openLocalFile();
        if (!state.activeDoc || !state.activeDoc.realPath) return;
      } else {
        return;
      }
    }

    const pathToCopy = state.activeDoc.realPath;
    try {
      await navigator.clipboard.writeText(pathToCopy);
      showToast(`已复制文件路径：${pathToCopy}`);
    } catch {
      showToast(`路径：${pathToCopy}`);
    }
  }

  // 一键复制当前文件本身（可直接在微信/QQ/网页里 Ctrl+V 发送真实 .md 文件！）
  async function copyCurrentFileObject() {
    const doc = state.activeDoc;
    if (!doc) return;

    if (!state.hasLocalBridge) {
      showToast("请通过「MD工作台.vbs」启动以使用复制文件对象功能");
      return;
    }

    // 复制文件本身前的未保存检测：对已存盘文件，开自动保存就静默同步，关自动保存或未存盘有改动才温和提醒
    if (doc.isDirty) {
      if (state.prefs.autoSave && hasDiskLink(doc)) {
        clearTimeout(state.autoSaveTimer);
        await saveCurrentDoc(false, true, true);
      } else if (hasDiskLink(doc)) {
        const choice = await showModal({
          title: "当前文稿有未保存的修改",
          desc: "自动保存目前处于关闭状态，请先保存后再复制文件，避免发给对方的是旧版本。",
          actions: [
            { label: "取消", value: "cancel", variant: "ghost" },
            { label: "先保存并复制文件", value: "save", variant: "primary" },
          ],
        });
        if (choice !== "save") return;
        const ok = await saveCurrentDoc(false, true, false);
        if (!ok) return;
      }
    }

    try {
      const res = await apiPost("/api/copy-file", {
        path: doc.realPath || null,
        name: doc.name,
        content: els.editorTextarea.value,
      });
      if (res.ok) {
        showToast(`已复制文件「${res.name}」，去微信或对话框按 Ctrl+V 即可发送！`);
      } else {
        showToast(res.error || "复制文件失败");
      }
    } catch {
      showToast("复制文件失败，请确认本地服务已运行");
    }
  }

  async function revealCurrentFileInExplorer() {
    const doc = state.activeDoc;
    if (!doc) return;
    if (!state.hasLocalBridge) {
      showToast("请通过「MD工作台.vbs」启动以打开资源管理器");
      return;
    }
    if (!doc.realPath) {
      showToast("这篇文稿还没保存到硬盘，点「保存」落盘后就能一键定位啦");
      return;
    }
    const res = await apiPost("/api/reveal-file", { path: doc.realPath });
    if (!res.ok) {
      showToast(res.error || "无法定位该文件");
    }
  }

  function ensureMdExt(name) {
    const clean = (name || "未命名文档").trim();
    return /\.(md|markdown|txt)$/i.test(clean) ? clean : `${clean}.md`;
  }

  function downloadBlob(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportBeautifulHtml() {
    const doc = state.activeDoc;
    const title = (doc ? doc.name : "文档").replace(/\.(md|markdown)$/i, "");
    const { html } = parseMarkdown(els.editorTextarea.value);
    const primary = getComputedStyle(document.documentElement).getPropertyValue("--md-primary").trim() || "#1a73e8";
    const bg = getComputedStyle(document.documentElement).getPropertyValue("--md-surface-container-low").trim() || "#f4f8ff";
    const quoteBg = getComputedStyle(document.documentElement).getPropertyValue("--md-quote-bg").trim() || "#f2f7ff";
    const codeBg = getComputedStyle(document.documentElement).getPropertyValue("--md-code-bg").trim() || "#f1f5fc";

    const fullHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(title)}</title>
<style>
  body { margin: 0; padding: 48px 20px; background: ${bg}; color: #1f2937; font-family: "HarmonyOS Sans SC","PingFang SC","Microsoft YaHei UI",sans-serif; line-height: 1.85; }
  article { max-width: 740px; margin: 0 auto; background: #fff; padding: 48px 54px; border-radius: 26px; box-shadow: 0 4px 24px rgba(15,23,42,0.06); }
  h1,h2,h3 { color: #111827; line-height: 1.38; margin-top: 1.6em; }
  h1 { border-bottom: 1.5px solid rgba(15,23,42,0.08); padding-bottom: 0.3em; }
  blockquote, .callout { margin: 1.2em 0; padding: 14px 18px; border-left: 4px solid ${primary}; background: ${quoteBg}; border-radius: 4px 16px 16px 4px; color: #374151; }
  .callout-title { font-weight: 700; color: ${primary}; margin-bottom: 6px; font-size: 13px; }
  code { font-family: Consolas, monospace; background: ${codeBg}; padding: 2px 6px; border-radius: 6px; color: ${primary}; }
  pre { background: ${codeBg}; padding: 16px; border-radius: 14px; overflow-x: auto; }
  pre code { background: none; padding: 0; color: #111827; }
  table { width: 100%; border-collapse: collapse; margin: 1.2em 0; }
  th, td { padding: 10px 14px; border-bottom: 1px solid rgba(15,23,42,0.08); text-align: left; }
  mark { background: #fef08a; padding: 1px 5px; border-radius: 5px; }
  .md-red { color: #e11d48; font-weight: 600; }
  .code-block-header { display: none; }
</style>
</head>
<body><article>${html}</article></body>
</html>`;
    downloadBlob(fullHtml, `${title}.html`, "text/html;charset=utf-8");
    showToast(`已导出「${title}.html」`);
  }

  // ========================================================================
  // 5. 写作增强：悬浮气泡、斜杠菜单、智能回车与同步滚动
  // ========================================================================
  function wrapSelection(before, after = before) {
    pushHistorySnapshot();
    const ta = els.editorTextarea;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = ta.value.slice(start, end);
    const replacement = `${before}${selected || "文字"}${after}`;
    ta.setRangeText(replacement, start, end, "select");
    if (!selected) {
      ta.setSelectionRange(start + before.length, start + before.length + 2);
    } else {
      ta.setSelectionRange(start + before.length, end + before.length);
    }
    ta.focus();
    handleEditorInput(true);
    pushHistorySnapshot();
    hideSelectionToolbar();
  }

  function insertLink() {
    pushHistorySnapshot();
    const ta = els.editorTextarea;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = ta.value.slice(start, end) || "链接文字";
    const replacement = `[${selected}](https://)`;
    ta.setRangeText(replacement, start, end, "end");
    const urlStart = start + selected.length + 3;
    ta.setSelectionRange(urlStart, urlStart + 8);
    ta.focus();
    handleEditorInput(true);
    pushHistorySnapshot();
    hideSelectionToolbar();
  }

  function showSelectionToolbarAtMouse(e) {
    const ta = els.editorTextarea;
    if (ta.selectionStart === ta.selectionEnd) {
      hideSelectionToolbar();
      return;
    }
    const x = Math.min(window.innerWidth - 180, Math.max(180, e.clientX));
    const y = Math.max(66, e.clientY - 52);
    els.selectionToolbar.style.left = `${x}px`;
    els.selectionToolbar.style.top = `${y}px`;
    els.selectionToolbar.classList.add("open");
  }

  function hideSelectionToolbar() {
    els.selectionToolbar.classList.remove("open");
  }

  function getCaretCoordinates(textarea, pos) {
    const div = document.createElement("div");
    const style = window.getComputedStyle(textarea);
    const props = [
      "fontFamily", "fontSize", "fontWeight", "letterSpacing", "lineHeight",
      "paddingTop", "paddingRight", "paddingBottom", "paddingLeft",
      "borderTopWidth", "borderLeftWidth", "boxSizing", "whiteSpace", "wordWrap",
    ];
    div.style.position = "fixed";
    div.style.visibility = "hidden";
    div.style.whiteSpace = "pre-wrap";
    div.style.wordWrap = "break-word";
    div.style.width = `${textarea.clientWidth}px`;
    props.forEach((p) => (div.style[p] = style[p]));

    div.textContent = textarea.value.slice(0, pos);
    const span = document.createElement("span");
    span.textContent = "\u200b";
    div.appendChild(span);
    document.body.appendChild(div);

    const taRect = textarea.getBoundingClientRect();
    const left = taRect.left + span.offsetLeft;
    const top = taRect.top + span.offsetTop - textarea.scrollTop;
    document.body.removeChild(div);
    return { left, top };
  }

  function renderSlashMenu() {
    els.slashList.innerHTML = SLASH_COMMANDS.map(
      (cmd, idx) =>
        `<button class="slash-item${idx === state.slashIndex ? " selected" : ""}" data-slash-idx="${idx}">` +
        `<span class="slash-item-title">${cmd.label}</span>` +
        `<span class="slash-item-hint">${escapeHtml(cmd.hint)}</span>` +
        `</button>`
    ).join("");
  }

  function openSlashMenu(triggerPos) {
    state.slashOpen = true;
    state.slashIndex = 0;
    state.slashTriggerPos = triggerPos;
    renderSlashMenu();

    const coords = getCaretCoordinates(els.editorTextarea, triggerPos + 1);
    const menuWidth = 240;
    const menuHeight = 320;
    const left = Math.min(window.innerWidth - menuWidth - 16, Math.max(16, coords.left));
    const top =
      coords.top + 30 + menuHeight > window.innerHeight
        ? Math.max(16, coords.top - menuHeight - 8)
        : coords.top + 30;

    els.slashMenu.style.left = `${left}px`;
    els.slashMenu.style.top = `${top}px`;
    els.slashMenu.classList.add("open");
  }

  function closeSlashMenu() {
    state.slashOpen = false;
    state.slashTriggerPos = -1;
    els.slashMenu.classList.remove("open");
  }

  function applySlashCommand(index) {
    const cmd = SLASH_COMMANDS[index];
    if (!cmd) return;
    pushHistorySnapshot();
    const ta = els.editorTextarea;
    const start = state.slashTriggerPos >= 0 ? state.slashTriggerPos : ta.selectionStart - 1;
    const end = ta.selectionStart;
    ta.setRangeText(cmd.insert, Math.max(0, start), end, "end");
    if (cmd.cursorOffset) {
      const pos = ta.selectionStart + cmd.cursorOffset;
      ta.setSelectionRange(pos, pos);
    }
    closeSlashMenu();
    ta.focus();
    handleEditorInput(true);
    pushHistorySnapshot();
  }

  function handleEditorInput(skipScheduleHistory = false) {
    const doc = state.activeDoc;
    if (doc) {
      doc.content = els.editorTextarea.value;
      doc.isDirty = true;
      doc.updatedAt = Date.now();
    }
    autoResizeTextarea();
    renderPreviewAndToc();
    updateSaveChip();
    updateActiveDocMetaInSidebar();
    if (!skipScheduleHistory) {
      scheduleTypingSnapshot();
    }
    updateHistoryButtons();

    // 仅对已落盘的硬盘文件执行自动覆盖保存；未存盘的新建文稿在后台静默防丢暂存
    clearTimeout(state.autoSaveTimer);
    if (doc) {
      if (state.prefs.autoSave && hasDiskLink(doc)) {
        state.autoSaveTimer = setTimeout(() => {
          saveCurrentDoc(false, true, true);
        }, 800);
      } else if (!doc.isFromFolder) {
        persistDraftsToLocalStorage();
      }
    }
  }

  function handleSmartEnter(e) {
    const ta = els.editorTextarea;
    const pos = ta.selectionStart;
    if (pos !== ta.selectionEnd) return;

    const lineStart = ta.value.lastIndexOf("\n", pos - 1) + 1;
    const currentLine = ta.value.slice(lineStart, pos);

    const taskMatch = currentLine.match(/^(\s*[-*+]\s+\[[ xX]\]\s+)(.*)$/);
    const ulMatch = !taskMatch && currentLine.match(/^(\s*[-*+]\s+)(.*)$/);
    const olMatch = currentLine.match(/^(\s*)(\d+)(\.\s+)(.*)$/);
    const quoteMatch = currentLine.match(/^(\s*>\s?)(.*)$/);

    const match = taskMatch || ulMatch || olMatch || quoteMatch;
    if (!match) return;

    e.preventDefault();
    pushHistorySnapshot();
    const contentAfterPrefix = olMatch ? olMatch[4] : match[2];

    if (contentAfterPrefix.trim() === "") {
      ta.setRangeText("\n", lineStart, pos, "end");
      handleEditorInput(true);
      pushHistorySnapshot();
      return;
    }

    let nextPrefix = "";
    if (taskMatch) nextPrefix = taskMatch[1].replace(/\[[xX]\]/, "[ ]");
    else if (ulMatch) nextPrefix = ulMatch[1];
    else if (olMatch) nextPrefix = `${olMatch[1]}${Number(olMatch[2]) + 1}${olMatch[3]}`;
    else if (quoteMatch) nextPrefix = quoteMatch[1];

    ta.setRangeText(`\n${nextPrefix}`, pos, pos, "end");
    handleEditorInput(true);
    pushHistorySnapshot();
  }

  // ========================================================================
  // 6. 弹出层定位管理
  // ========================================================================
  function togglePopover(popover, triggerBtn) {
    const isOpen = popover.classList.contains("open");
    closeAllPopovers();
    if (!isOpen) {
      const rect = triggerBtn.getBoundingClientRect();
      popover.style.top = `${rect.bottom + 8}px`;
      popover.style.right = `${Math.max(12, window.innerWidth - rect.right)}px`;
      popover.classList.add("open");
    }
  }

  function closeAllPopovers() {
    els.appearancePopover.classList.remove("open");
    els.morePopover.classList.remove("open");
    if (els.slotsPopover) els.slotsPopover.classList.remove("open");
    if (els.addMenuWrap) {
      els.addMenuWrap.classList.remove("open");
      if (els.btnAddMenu) els.btnAddMenu.setAttribute("aria-expanded", "false");
    }
  }

  // ========================================================================
  // 7. 事件绑定
  // ========================================================================
  function bindEvents() {
    if (els.btnAddMenu && els.addMenuWrap) {
      els.btnAddMenu.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = !els.addMenuWrap.classList.contains("open");
        closeAllPopovers();
        if (willOpen) {
          els.addMenuWrap.classList.add("open");
          els.btnAddMenu.setAttribute("aria-expanded", "true");
        }
      });
    }

    els.btnNewDoc.addEventListener("click", () => {
      closeAllPopovers();
      createNewDoc();
    });
    els.btnOpenFile.addEventListener("click", () => {
      closeAllPopovers();
      openLocalFile();
    });
    els.btnOpenFolder.addEventListener("click", () => {
      closeAllPopovers();
      openLocalFolder();
    });
    if (els.btnNewVFolder) {
      els.btnNewVFolder.addEventListener("click", createVirtualFolder);
    }
    els.btnRefreshFolder.addEventListener("click", async () => {
      await scanFolderFiles();
      showToast("已刷新当前目录");
    });
    els.btnExitFolder.addEventListener("click", async () => {
      await flushBeforeSwitch();
      state.folderHandle = null;
      state.folderRealPath = "";
      state.folderFiles = [];
      if (state.drafts.length > 0) {
        openDocObject(state.drafts[0]);
      } else {
        renderFileList();
      }
      showToast("已切换回本地文稿列表");
    });

    els.fileSearchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderFileList();
    });

    els.btnToggleSidebar.addEventListener("click", () => {
      state.prefs.sidebarCollapsed = !state.prefs.sidebarCollapsed;
      applyPrefs();
      savePrefs();
    });

    if (els.btnCloseSidebarMobile) {
      els.btnCloseSidebarMobile.addEventListener("click", () => {
        state.prefs.sidebarCollapsed = true;
        applyPrefs();
        savePrefs();
      });
    }

    els.autoSaveToggle.addEventListener("click", async () => {
      const doc = state.activeDoc;
      // 若当前文稿尚未保存到硬盘，无法开启自动保存，明确提醒并引导先保存一次到本地
      if (!hasDiskLink(doc)) {
        const choice = await showModal({
          title: "需要先保存到本地",
          desc: "当前文稿还没有保存为本地文件，请先保存到电脑硬盘后，再开启自动保存。",
          actions: [
            { label: "稍后再说", value: "cancel", variant: "ghost" },
            { label: "立即保存到本地并开启", value: "save", variant: "primary" },
          ],
        });
        if (choice === "save") {
          const ok = await saveCurrentDoc(false, false, false);
          if (ok && hasDiskLink(state.activeDoc)) {
            state.prefs.autoSave = true;
            savePrefs();
            updateSaveChip();
            showToast("已保存到本地并开启自动保存");
          }
        }
        return;
      }

      state.prefs.autoSave = !state.prefs.autoSave;
      savePrefs();
      if (state.prefs.autoSave && doc && doc.isDirty) {
        await saveCurrentDoc(false, true, true);
      } else {
        updateSaveChip();
      }
      showToast(state.prefs.autoSave ? "已开启自动保存" : "已关闭自动保存");
    });

    els.docTitleInput.addEventListener("input", (e) => {
      if (!state.activeDoc || state.activeDoc.isFromFolder) return;
      state.activeDoc.name = e.target.value || "未命名文档.md";
      persistDraftsToLocalStorage();
      updateSaveChip();
      renderFileList();
    });

    els.btnUndo.addEventListener("click", performUndo);
    els.btnRedo.addEventListener("click", performRedo);
    els.btnSave.addEventListener("click", () => saveCurrentDoc(false, false));

    els.btnSaveSlots.addEventListener("click", (e) => {
      e.stopPropagation();
      renderSaveSlots();
      togglePopover(els.slotsPopover, els.btnSaveSlots);
    });

    els.slotsList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-slot-action]");
      if (!btn) return;
      const action = btn.dataset.slotAction;
      const idx = Number(btn.dataset.slotIdx);
      if (action === "save") saveToSlot(idx);
      else if (action === "load") loadFromSlot(idx);
      else if (action === "clear") clearSlot(idx);
    });

    document.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => setViewMode(btn.dataset.mode, true));
    });

    els.btnToggleToc.addEventListener("click", () => {
      state.prefs.tocOpen = !state.prefs.tocOpen;
      applyPrefs();
      savePrefs();
    });

    els.tocList.addEventListener("click", (e) => {
      const btn = e.target.closest(".toc-link");
      if (!btn) return;
      const targetId = btn.dataset.target;
      const headingEl = document.getElementById(targetId);
      if (headingEl && state.prefs.mode !== "write") {
        headingEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      const lineIdx = Number(btn.dataset.line);
      if (!Number.isNaN(lineIdx) && state.prefs.mode !== "read") {
        const lines = els.editorTextarea.value.split("\n");
        let offset = 0;
        for (let k = 0; k < lineIdx && k < lines.length; k++) {
          offset += lines[k].length + 1;
        }
        els.editorTextarea.focus();
        els.editorTextarea.setSelectionRange(offset, offset);
        const ratio = lineIdx / Math.max(1, lines.length);
        els.editorPane.scrollTo({
          top: ratio * (els.editorPane.scrollHeight - els.editorPane.clientHeight),
          behavior: "smooth",
        });
      }
    });

    els.btnAppearance.addEventListener("click", (e) => {
      e.stopPropagation();
      togglePopover(els.appearancePopover, els.btnAppearance);
    });

    document.querySelectorAll(".palette-swatch").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.prefs.palette = btn.dataset.palettePick;
        applyPrefs();
        savePrefs();
      });
    });

    els.btnThemeToggle.addEventListener("click", () => {
      state.prefs.theme = state.prefs.theme === "dark" ? "light" : "dark";
      applyPrefs();
      savePrefs();
      showToast(state.prefs.theme === "dark" ? "已切换至夜间护眼模式" : "已切换至清透浅色模式");
    });

    els.btnFontSmaller.addEventListener("click", () => {
      state.prefs.fontSize = Math.max(13, state.prefs.fontSize - 1);
      applyPrefs();
      autoResizeTextarea();
      savePrefs();
    });

    els.btnFontLarger.addEventListener("click", () => {
      state.prefs.fontSize = Math.min(22, state.prefs.fontSize + 1);
      applyPrefs();
      autoResizeTextarea();
      savePrefs();
    });

    els.serifSwitch.addEventListener("click", () => {
      state.prefs.serif = !state.prefs.serif;
      applyPrefs();
      savePrefs();
    });

    els.btnMoreMenu.addEventListener("click", (e) => {
      e.stopPropagation();
      togglePopover(els.morePopover, els.btnMoreMenu);
    });

    els.btnCopyPath.addEventListener("click", () => {
      closeAllPopovers();
      copyCurrentFilePath();
    });

    els.btnCopyFileObj.addEventListener("click", () => {
      closeAllPopovers();
      copyCurrentFileObject();
    });

    els.btnRevealFile.addEventListener("click", () => {
      closeAllPopovers();
      revealCurrentFileInExplorer();
    });

    els.btnSaveAs.addEventListener("click", () => {
      closeAllPopovers();
      saveCurrentDoc(true, false);
    });

    els.btnExportHtml.addEventListener("click", () => {
      closeAllPopovers();
      exportBeautifulHtml();
    });

    els.btnPrintPdf.addEventListener("click", () => {
      closeAllPopovers();
      window.print();
    });

    els.btnCopyMarkdown.addEventListener("click", async () => {
      closeAllPopovers();
      try {
        await navigator.clipboard.writeText(els.editorTextarea.value);
        showToast("已复制全文 Markdown 源码");
      } catch {
        showToast("复制失败，请手动 Ctrl+A 复制");
      }
    });

    els.btnLoadGuide.addEventListener("click", async () => {
      closeAllPopovers();
      await flushBeforeSwitch();
      state.folderHandle = null;
      state.folderRealPath = "";

      // 排版示范指南全局唯一，已存在则直接切换过去，绝不重复新建
      const existingGuide = state.drafts.find(
        (d) =>
          d.id === "builtin-guide" ||
          d.id.startsWith("guide-") ||
          d.name === "MD工作台排版示范指南.md"
      );
      if (existingGuide) {
        expandVirtualFolderOfDoc(existingGuide);
        openDocObject(existingGuide);
        showToast("已切换到排版示范指南");
        return;
      }

      const guideDoc = {
        id: "builtin-guide",
        name: "MD工作台排版示范指南.md",
        content: WELCOME_MARKDOWN,
        updatedAt: Date.now(),
        realPath: null,
        virtualFolderId: null,
        handle: null,
        isDirty: false,
        isFromFolder: false,
      };
      state.drafts.unshift(guideDoc);
      persistDraftsToLocalStorage();
      openDocObject(guideDoc);
      showToast("已打开排版示范指南");
    });

    // 自定义弹窗交互（点击遮罩取消、输入框回车提交）
    els.modalBackdrop.addEventListener("click", (e) => {
      if (e.target === els.modalBackdrop) closeModal(null);
    });
    els.modalInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        closeModal(els.modalInput.value.trim());
      } else if (e.key === "Escape") {
        e.preventDefault();
        closeModal(null);
      }
    });

    els.btnFocusMode.addEventListener("click", () => {
      els.appShell.classList.add("focus-mode");
      showToast("已进入沉浸专注模式，按 Esc 或点右上角退出");
    });

    els.btnExitFocus.addEventListener("click", () => {
      els.appShell.classList.remove("focus-mode");
    });

    els.editorTextarea.addEventListener("input", () => {
      handleEditorInput();
      const ta = els.editorTextarea;
      const pos = ta.selectionStart;
      const before = ta.value.slice(0, pos);
      const justTypedSlash =
        before.endsWith("/") &&
        (before.length === 1 || before[before.length - 2] === "\n" || before[before.length - 2] === " ");

      if (justTypedSlash) {
        openSlashMenu(pos - 1);
      } else if (state.slashOpen) {
        if (pos <= state.slashTriggerPos || ta.value[state.slashTriggerPos] !== "/") {
          closeSlashMenu();
        }
      }
    });

    els.editorTextarea.addEventListener("keydown", (e) => {
      if (state.slashOpen) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          state.slashIndex = (state.slashIndex + 1) % SLASH_COMMANDS.length;
          renderSlashMenu();
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          state.slashIndex = (state.slashIndex - 1 + SLASH_COMMANDS.length) % SLASH_COMMANDS.length;
          renderSlashMenu();
          return;
        }
        if (e.key === "Enter") {
          e.preventDefault();
          applySlashCommand(state.slashIndex);
          return;
        }
        if (e.key === "Escape") {
          e.preventDefault();
          closeSlashMenu();
          return;
        }
      }

      if (e.key === "Tab") {
        e.preventDefault();
        pushHistorySnapshot();
        const ta = els.editorTextarea;
        const start = ta.selectionStart;
        const end = ta.selectionEnd;
        ta.setRangeText("  ", start, end, "end");
        handleEditorInput(true);
        pushHistorySnapshot();
        return;
      }

      if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        handleSmartEnter(e);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "b") {
        e.preventDefault();
        wrapSelection("**");
        return;
      }
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "i") {
        e.preventDefault();
        wrapSelection("*");
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "r") {
        e.preventDefault();
        wrapSelection("!!");
        return;
      }
    });

    els.editorTextarea.addEventListener("mouseup", (e) => {
      setTimeout(() => showSelectionToolbarAtMouse(e), 10);
    });
    els.editorTextarea.addEventListener("blur", () => {
      setTimeout(hideSelectionToolbar, 180);
    });

    els.selectionToolbar.addEventListener("mousedown", (e) => {
      e.preventDefault();
      const btn = e.target.closest(".sel-btn");
      if (!btn) return;
      if (btn.dataset.action === "link") {
        insertLink();
      } else if (btn.dataset.wrap) {
        wrapSelection(btn.dataset.wrap);
      }
    });

    els.slashList.addEventListener("mousedown", (e) => {
      e.preventDefault();
      const item = e.target.closest(".slash-item");
      if (!item) return;
      applySlashCommand(Number(item.dataset.slashIdx));
    });

    els.previewContent.addEventListener("click", async (e) => {
      const cb = e.target.closest(".task-checkbox");
      if (cb) {
        const lineIdx = Number(cb.dataset.line);
        const lines = els.editorTextarea.value.split("\n");
        if (lines[lineIdx] !== undefined) {
          pushHistorySnapshot();
          lines[lineIdx] = cb.checked
            ? lines[lineIdx].replace(/\[ \]/, "[x]")
            : lines[lineIdx].replace(/\[[xX]\]/, "[ ]");
          els.editorTextarea.value = lines.join("\n");
          handleEditorInput(true);
          pushHistorySnapshot();
        }
        return;
      }

      const copyBtn = e.target.closest(".code-copy-btn");
      if (copyBtn) {
        const code = decodeURIComponent(copyBtn.dataset.copy || "");
        try {
          await navigator.clipboard.writeText(code);
          copyBtn.textContent = "已复制";
          setTimeout(() => (copyBtn.textContent = "复制"), 1400);
        } catch {
          showToast("复制失败");
        }
      }
    });

    function syncScroll(source, target) {
      if (state.prefs.mode !== "split" || state.isSyncingScroll) return;
      state.isSyncingScroll = true;
      const maxSrc = source.scrollHeight - source.clientHeight;
      const maxTgt = target.scrollHeight - target.clientHeight;
      if (maxSrc > 0 && maxTgt > 0) {
        target.scrollTop = (source.scrollTop / maxSrc) * maxTgt;
      }
      requestAnimationFrame(() => {
        state.isSyncingScroll = false;
      });
    }

    els.editorPane.addEventListener("scroll", () => syncScroll(els.editorPane, els.previewPane));
    els.previewPane.addEventListener("scroll", () => syncScroll(els.previewPane, els.editorPane));

    document.addEventListener("click", (e) => {
      if (
        !e.target.closest("#appearancePopover") &&
        !e.target.closest("#btnAppearance") &&
        !e.target.closest("#morePopover") &&
        !e.target.closest("#btnMoreMenu") &&
        !e.target.closest("#slotsPopover") &&
        !e.target.closest("#btnSaveSlots") &&
        !e.target.closest("#addMenuWrap")
      ) {
        closeAllPopovers();
      }
      if (!e.target.closest("#slashMenu")) {
        closeSlashMenu();
      }
      if (
        window.innerWidth <= 880 &&
        !state.prefs.sidebarCollapsed &&
        !e.target.closest("#sidebar") &&
        !e.target.closest("#btnToggleSidebar")
      ) {
        state.prefs.sidebarCollapsed = true;
        applyPrefs();
      }
    });

    document.addEventListener("keydown", (e) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const inSmallInput =
        document.activeElement === els.docTitleInput ||
        document.activeElement === els.fileSearchInput ||
        document.activeElement === els.modalInput;

      if (e.key === "Escape" && els.modalBackdrop.classList.contains("open")) {
        e.preventDefault();
        closeModal(null);
        return;
      }

      if (mod && !e.altKey && !inSmallInput && key === "z") {
        e.preventDefault();
        if (e.shiftKey) performRedo();
        else performUndo();
        return;
      }
      if (mod && !e.altKey && !inSmallInput && key === "y") {
        e.preventDefault();
        performRedo();
        return;
      }
      if (mod && key === "s") {
        e.preventDefault();
        saveCurrentDoc(e.shiftKey, false);
      } else if (mod && key === "o") {
        e.preventDefault();
        openLocalFile();
      } else if (mod && key === "n") {
        e.preventDefault();
        createNewDoc();
      } else if (e.altKey && e.key === "1") {
        e.preventDefault();
        setViewMode("write", true);
      } else if (e.altKey && e.key === "2") {
        e.preventDefault();
        setViewMode("split", true);
      } else if (e.altKey && e.key === "3") {
        e.preventDefault();
        setViewMode("read", true);
      } else if (e.key === "Escape") {
        closeAllPopovers();
        closeSlashMenu();
        hideSelectionToolbar();
        if (els.appShell.classList.contains("focus-mode")) {
          els.appShell.classList.remove("focus-mode");
        }
      }
    });

    // 关闭窗口前防丢保护（仅在关闭自动保存且硬盘文件有未存改动时提醒）
    window.addEventListener("beforeunload", (e) => {
      if (state.activeDoc && hasDiskLink(state.activeDoc) && state.activeDoc.isDirty && !state.prefs.autoSave) {
        e.preventDefault();
        e.returnValue = "";
      }
    });

    els.fallbackFileInput.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      await flushBeforeSwitch();
      const content = await file.text();
      const existing = state.drafts.find((d) => !d.realPath && d.name === file.name);
      if (existing) {
        if (!existing.isDirty) {
          existing.content = content;
          existing.updatedAt = file.lastModified || Date.now();
        }
        expandVirtualFolderOfDoc(existing);
        persistDraftsToLocalStorage();
        openDocObject(existing);
        showToast(`「${file.name}」已在列表中，已为你直接切换`);
      } else {
        const doc = {
          id: "local-" + Date.now(),
          name: file.name,
          content,
          updatedAt: file.lastModified || Date.now(),
          realPath: null,
          virtualFolderId: null,
          handle: null,
          isDirty: false,
          isFromFolder: false,
        };
        state.drafts.unshift(doc);
        persistDraftsToLocalStorage();
        openDocObject(doc);
        showToast(`已打开「${file.name}」`);
      }
      els.fallbackFileInput.value = "";
    });

    function isExternalFileDrag(e) {
      if (state.dragItem) return false;
      const types = e.dataTransfer && e.dataTransfer.types ? Array.from(e.dataTransfer.types) : [];
      return types.includes("Files");
    }

    let dragCounter = 0;
    window.addEventListener("dragenter", (e) => {
      if (!isExternalFileDrag(e)) return;
      e.preventDefault();
      dragCounter++;
      els.dropOverlay.classList.add("visible");
    });
    window.addEventListener("dragover", (e) => {
      if (!isExternalFileDrag(e)) return;
      e.preventDefault();
    });
    window.addEventListener("dragleave", (e) => {
      if (!isExternalFileDrag(e)) return;
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) {
        els.dropOverlay.classList.remove("visible");
      }
    });
    window.addEventListener("drop", async (e) => {
      if (!isExternalFileDrag(e)) return;
      e.preventDefault();
      dragCounter = 0;
      els.dropOverlay.classList.remove("visible");
      await flushBeforeSwitch();

      const items = e.dataTransfer && e.dataTransfer.items;
      if (items && items.length > 0 && typeof items[0].getAsFileSystemHandle === "function") {
        try {
          const handle = await items[0].getAsFileSystemHandle();
          if (handle && handle.kind === "file") {
            await loadFromFileHandle(handle);
            return;
          }
          if (handle && handle.kind === "directory") {
            state.folderHandle = handle;
            state.folderName = handle.name;
            await scanFolderFiles();
            if (state.folderFiles.length > 0) await openFolderFile(state.folderFiles[0]);
            showToast(`已打开拖入的目录「${handle.name}」`);
            return;
          }
        } catch {
          // 降级到普通 File
        }
      }

      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) {
        const content = await file.text();
        const existing = state.drafts.find((d) => !d.realPath && d.name === file.name);
        if (existing) {
          if (!existing.isDirty) {
            existing.content = content;
            existing.updatedAt = file.lastModified || Date.now();
          }
          expandVirtualFolderOfDoc(existing);
          persistDraftsToLocalStorage();
          openDocObject(existing);
          showToast(`「${file.name}」已在列表中，已为你直接切换`);
        } else {
          const doc = {
            id: "drop-" + Date.now(),
            name: file.name,
            content,
            updatedAt: file.lastModified || Date.now(),
            realPath: null,
            virtualFolderId: null,
            handle: null,
            isDirty: false,
            isFromFolder: false,
          };
          state.drafts.unshift(doc);
          persistDraftsToLocalStorage();
          openDocObject(doc);
          showToast(`已打开「${file.name}」`);
        }
      }
    });

    window.addEventListener("resize", autoResizeTextarea);
  }

  // ========================================================================
  // 8. 启动初始化
  // ========================================================================
  async function init() {
    try {
      const res = await fetch("/api/ping");
      const data = await res.json();
      if (data && data.ok) {
        state.hasLocalBridge = true;
      }
    } catch {
      state.hasLocalBridge = false;
    }
    loadSaveSlots();
    loadPrefs();
    if (window.innerWidth <= 880 && !state.prefs.sidebarCollapsed) {
      state.prefs.sidebarCollapsed = true;
      applyPrefs();
    }
    loadInitialDocs();
    setupResizers();
    bindEvents();
    // 每 30 秒自动刷新顶栏“保存于 x 分钟前”相对时长
    setInterval(() => updateSaveChip(), 30000);
  }

  init();
})();
