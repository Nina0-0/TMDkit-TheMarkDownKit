/* ==========================================================================
   TMDkit (TheMarkDownKit) — 自研增量渲染引擎与本地原生交互
   零外部依赖 · 纯本地离线 · 增量补丁渲染 · 悬停行对齐定位 · 100% 中文
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY_DOCS = "tmdkit_docs_v1";
  const STORAGE_KEY_PREFS = "tmdkit_prefs_v1";
  const STORAGE_KEY_SLOTS = "tmdkit_slots_v1";
  const STORAGE_KEY_VFOLDERS = "tmdkit_vfolders_v1";
  const MAX_HISTORY_STEPS = 150;

  const FALLBACK_README_MD = `# TheMarkDownKit (TMDkit)

> 轻盈、纯粹、忠诚于你，把注意力还给信息本身，让思维自由流淌。

一个双击即开、零第三方依赖、纯本地运行的中文 Markdown 写作与阅读工具。

- **自由美学**：12 套清透动态色卡、浅色与护眼夜间双主题、书卷衬线字体与字号调节
- **自由视野**：写作 / 对照 / 阅读三态切换，三栏自由拖拽调宽，对照模式悬停行旁一键高亮对齐
- **自由思考**：虚拟分组与自由拖拽排序，与电脑硬盘真实路径相互独立
- **自由回档**：独立百步撤销重做引擎，叠加 3 档可命名版本存档
- **自由分享**：一键复制本机路径、一键复制文件本身直接粘贴发送、支持导出美观 HTML 与 PDF

点击右上角菜单中的「打开 Markdown 语法词典」，可随时查阅全部支持的排版语法与快捷键。
`;

  const SYNTAX_DICTIONARY_MD = `# Markdown 语法速查词典

左侧为原始语法，右侧为实时排版效果。对照模式下把鼠标移到任意一行外侧空白处，点击出现的定位按钮即可双边淡色高亮并水平对齐。

---

## 一、标题与大纲层级

在行首使用 1 到 6 个 \`#\` 加一个空格，即可生成六级标题，并自动汇总到右上角「文档大纲」中。

# 一级标题（文档主标题）
## 二级标题（核心章节）
### 三级标题（小节要点）
#### 四级标题（细分说明）
##### 五级标题
###### 六级标题

---

## 二、文字强调与行内样式

把符号包在文字两侧，或者直接选中文字，在上方浮出的快捷气泡里一键套用。

- **粗体强调**：输入 \`**粗体文字**\` 或 \`__粗体文字__\`，快捷键 \`Ctrl + B\`
- *斜体文字*：输入 \`*斜体文字*\`，快捷键 \`Ctrl + I\`
- ***粗斜体***：输入 \`***粗斜体***\`
- ~~删除线~~：输入 \`~~不需要的内容~~\`
- !!经典标红!!：输入 \`!!核心重点!!\`（TMDkit 特色语法，快捷键 \`Ctrl + Shift + R\`）
- ==荧光高亮==：输入 \`==需要划重点的句子==\`
- 行内代码：用反引号包裹，例如 \`const app = "TMDkit"\`
- 上标与下标：化学式 H~2~O、CO~2~，数学公式 E = mc^2^、2^10^ = 1024（分别使用 \`~下标~\` 与 \`^上标^\`）

---

## 三、列表与可勾选待办

### 1. 无序列表与多级嵌套

使用 \`-\`、\`*\` 或 \`+\` 加空格开头，按 \`Tab\` 或输入两个空格即可缩进为子层级，回车会自动续行。

- 灵感收集
  - 随手记下脑海里的片段
  - 整理成结构清晰的大纲
    - 支持继续缩进第三层级
- 定稿打磨
  - 切换书卷衬线字体通读一遍

### 2. 有序编号列表

输入 \`1. \` 开头，回车会自动顺延编号 \`2. \`、\`3. \`。

1. 明确这一篇文稿想说清楚的核心观点
2. 拆解成三个左右的支撑论据
   1. 用具体例子替代空泛形容
   2. 重要结论可以用 !!标红!! 或 ==高亮== 标出
3. 存一个版本档位，放心大胆删改精简

### 3. 可交互待办清单

使用 \`- [ ] \` 表示未完成，\`- [x] \` 表示已完成。在右侧预览区直接点击方框，左侧源码会自动同步勾选状态。

- [x] 学会使用 \`-\` 与数字编写嵌套列表
- [x] 试试把鼠标停在这一行右侧空白处，点一下定位按钮
- [ ] 在右侧预览里直接点一下这个小方框试试看

---

## 四、引用块与提示卡片

### 1. 普通引用

在行首加上 \`> \` 即可生成引用块，适合摘录金句或补充背景。

> 好的工具应当像空气一样轻盈，让你专注于正在表达的想法本身。
> 连续多行都以 \`>\` 开头时，会自动合并在同一张引用卡片里。

### 2. 五种语义提示卡片

在引用第一行写上对应标签，即可渲染出带色条的提示卡片。

> [!NOTE]
> **备忘说明**（\`> [!NOTE]\`）：适合补充说明、术语解释或背景信息。

> [!TIP]
> **灵感小贴士**（\`> [!TIP]\`）：适合分享顺手技巧、推荐做法或隐藏用法。

> [!IMPORTANT]
> **重要提示**（\`> [!IMPORTANT]\`）：适合提醒读者不要忽略的关键前提。

> [!WARNING]
> **需要注意**（\`> [!WARNING]\`）：适合标注容易踩坑的细节或边界条件。

> [!CAUTION]
> **特别留意**（\`> [!CAUTION]\`）：适合提醒高风险操作或不可逆改动。

---

## 五、超链接与图片

### 1. 超链接

超链接就是「点这段文字，就能跳去指定网址」。格式为 \`[显示文字](目标网址)\`，还可以顺手加一段鼠标悬停说明。

- 普通链接：[访问 Markdown 规范介绍](https://commonmark.org)
- 带悬停提示：[把鼠标停在我上面看看](https://github.com "点击将在浏览器新标签页打开")

### 2. 图片（支持网络图片、相对路径与本机任意绝对路径）

图片语法只是在超链接前面多加一个英文叹号 \`!\`，格式为 \`![图片说明](图片地址)\`。

- 网络图片：\`![风景图](https://example.com/photo.png)\`
- 相对路径图片：\`![界面预览](assets/preview.png)\`（自动以**当前这篇文档所在目录**为基准寻找图片，不限定固定文件夹）
- 本机任意绝对路径：\`![冬日风景](C:\\Users\\你的用户名\\Pictures\\photo.png)\`（无需复制图片，支持空格、反斜杠、\`file:///\`，直接用 Windows 右键「复制文件地址」带双引号粘进来也能识别，未保存草稿中同样即时显示）

---

## 六、表格与列对齐

第一行写表头，第二行用连字符与冒号控制对齐方向：\` :--- \` 左对齐、\` :---: \` 居中、\` ---: \` 右对齐。表格单元格内同样支持粗体、标红与行内代码。

| 语法元素 | 写法示例 | 对齐示范（右对齐） |
| :--- | :---: | ---: |
| 粗体强调 | \`**重点**\` | 100% |
| 经典标红 | \`!!重点!!\` | !!醒目!! |
| 荧光高亮 | \`==高亮==\` | ==常用== |
| 行内代码 | \`\\\`code\\\`\` | \`v1.0\` |

---

## 七、代码块与分割线

### 1. 围栏代码块

用连续三个反引号 \`\`\` 包裹代码，第一行后面写上语言名称（如 \`javascript\`、\`python\`、\`bash\`、\`json\`），渲染后右上角会自动附带「复制」按钮。

\`\`\`javascript
// 一段整洁的示例代码
function greet(name) {
  return \`你好，\${name}，祝写作顺畅！\`;
}
console.log(greet("TMDkit"));
\`\`\`

### 2. 水平分割线

在独立空行中输入三个及以上连字符 \`---\`、星号 \`***\` 或下划线 \`___\`，即可画出一条柔和的分割线。

---

## 八、转义字符与换行技巧

- **显示原始符号**：如果在文字前面加上反斜杠 \`\\\`，符号就会原样显示而不会被解析，例如 \\*这段不会变斜体\\*、\\!\\!这段不会变红\\!\\!。
- **段内换行与分段**：
  直接按一次回车会留在同一段落内紧接换行；
  中间空出一整行再写，则会开启全新的独立段落。

---

## 九、TMDkit 快捷操作速查

| 操作或快捷键 | 效果说明 |
| :--- | :--- |
| 空行输入 \`/\` | 呼出中文排版菜单，上下键选择、回车插入 |
| 鼠标选中任意文字 | 自动浮出格式小气泡，一键加粗、标红、高亮、加链接 |
| 悬停行外侧空白处 | 浮现定位按钮，点击后右侧预览迅速水平对齐并双边淡色高亮半秒 |
| \`Ctrl + S\` / \`Ctrl + Shift + S\` | 原地覆盖保存 / 另存为独立 \`.md\` 文件 |
| \`Ctrl + Z\` / \`Ctrl + Y\` | 独立百步撤销 / 重做（写字、标红、读档都能稳稳撤回） |
| \`Ctrl + B\` / \`Ctrl + I\` / \`Ctrl + Shift + R\` | 选中文字一键粗体 / 斜体 / 经典标红 |
| \`Ctrl + N\` / \`Ctrl + O\` | 新建文稿 / 打开本地文件 |
| \`Alt + 1\` / \`Alt + 2\` / \`Alt + 3\` | 快速切换写作 / 对照 / 阅读三种视图 |
| \`Tab\` / \`Esc\` | 插入两格缩进 / 退出沉浸专注模式或关闭弹窗 |
`;

  const SLASH_COMMANDS = [
    { label: "大标题", hint: "# 标题", insert: "# ", cursorOffset: 0 },
    { label: "中标题", hint: "## 标题", insert: "## ", cursorOffset: 0 },
    { label: "小标题", hint: "### 标题", insert: "### ", cursorOffset: 0 },
    { label: "经典标红", hint: "!!重点!!", insert: "!!重点文字!!", cursorOffset: -2 },
    { label: "荧光高亮", hint: "==高亮==", insert: "==高亮内容==", cursorOffset: -2 },
    { label: "待办清单", hint: "- [ ] 任务", insert: "- [ ] ", cursorOffset: 0 },
    { label: "无序列表", hint: "- 项目", insert: "- ", cursorOffset: 0 },
    { label: "编号列表", hint: "1. 项目", insert: "1. ", cursorOffset: 0 },
    { label: "引用语录", hint: "> 引用", insert: "> ", cursorOffset: 0 },
    { label: "灵感提示卡", hint: "> [!TIP]", insert: "> [!TIP]\n> ", cursorOffset: 0 },
    { label: "重要提示卡", hint: "> [!IMPORTANT]", insert: "> [!IMPORTANT]\n> ", cursorOffset: 0 },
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
    editorLineFlash: document.getElementById("editorLineFlash"),
    syncLocateBtn: document.getElementById("syncLocateBtn"),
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
    autoSaveTimer: null,
    snackbarTimer: null,

    // 自研增量渲染与悬停定位引擎状态
    renderRafId: 0,
    statsTimer: null,
    persistTimer: null,
    lastTocSignature: "",
    lineLayoutDirty: true,
    lineLayoutCache: null,
    hoverLocateLine: -1,
    hoverLocateSide: "right",
    hoverMoveRafId: 0,
    previewScrollAnimId: 0,
    locateFlashTimer: null,
  };

  const hasFileSystemAPI =
    typeof window.showOpenFilePicker === "function" && window.isSecureContext;

  // 一次性平滑迁移旧存储键，确保既有笔记、分组、存档与偏好零丢失
  function migrateLegacyStorage() {
    const pairs = [
      ["qingjian_local_drafts_v1", STORAGE_KEY_DOCS],
      ["qingjian_prefs_v2", STORAGE_KEY_PREFS],
      ["qingjian_save_slots_v1", STORAGE_KEY_SLOTS],
      ["tmd_virtual_folders_v1", STORAGE_KEY_VFOLDERS],
    ];
    for (const [oldKey, newKey] of pairs) {
      try {
        if (localStorage.getItem(newKey) === null) {
          const oldVal = localStorage.getItem(oldKey);
          if (oldVal !== null) {
            localStorage.setItem(newKey, oldVal);
          }
        }
      } catch {
        // 忽略存储异常
      }
    }
  }

  // ========================================================================
  // 1. 自研离线 Markdown 块级解析与行映射引擎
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

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function parseImageDestAndTitle(inner) {
    const s = inner.trim();
    if (s.startsWith("<")) {
      const closeIdx = s.indexOf(">");
      if (closeIdx > 1) {
        const dest = s.slice(1, closeIdx).trim();
        const rest = s.slice(closeIdx + 1).trim();
        const tm = rest.match(/^["']([^"']*)["']$/);
        return { dest, title: tm ? tm[1] : "" };
      }
    }
    const quotedWhole = s.match(/^"([^"]+)"$/) || s.match(/^'([^']+)'$/);
    if (quotedWhole) {
      return { dest: quotedWhole[1].trim(), title: "" };
    }
    const withTitle = s.match(/^(.+?)\s+"([^"]*)"$/);
    if (withTitle) {
      return { dest: withTitle[1].trim().replace(/^["']|["']$/g, ""), title: withTitle[2] };
    }
    return { dest: s, title: "" };
  }

  function isAbsoluteLocalPath(p) {
    return (
      /^[a-zA-Z]:[\\/]/.test(p) ||
      /^\\\\[^\\]/.test(p) ||
      /^file:\/\//i.test(p) ||
      (/^\/(?!api\/)/.test(p) && !/^\/\//.test(p))
    );
  }

  function renderInline(raw) {
    const codeTokens = [];
    let text = raw.replace(/`([^`\n]+)`/g, (_, code) => {
      const idx = codeTokens.length;
      codeTokens.push(`<code>${escapeHtml(code)}</code>`);
      return `\u0000CODE${idx}\u0000`;
    });

    // 图片 ![alt](src) — 在反斜杠转义前优先解析，避免 Windows 路径里的反斜杠/下划线/空格被误转义
    // 支持：网络图片、相对当前文档目录的路径、本机任意绝对路径（含引号、空格、file:///）
    const mediaTokens = [];
    text = text.replace(/!\[([^\]]*)\]\((<[^>\n]+>(?:\s+"[^"\n]*")?|[^)\n]+)\)/g, (_, rawAlt, inner) => {
      const { dest, title } = parseImageDestAndTitle(inner);
      const safeSrc = sanitizeUrl(dest);
      let resolvedSrc = safeSrc;
      const isRemoteOrData = /^(https?:|data:|blob:|\/api\/)/i.test(safeSrc);
      if (!isRemoteOrData && state.hasLocalBridge) {
        if (isAbsoluteLocalPath(safeSrc)) {
          resolvedSrc = `/api/local-image?src=${encodeURIComponent(safeSrc)}`;
        } else if (state.activeDoc && state.activeDoc.realPath) {
          resolvedSrc =
            `/api/local-image?base=${encodeURIComponent(state.activeDoc.realPath)}` +
            `&src=${encodeURIComponent(safeSrc)}`;
        }
      }
      const idx = mediaTokens.length;
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
      mediaTokens.push(
        `<img src="${escapeHtml(resolvedSrc)}" alt="${escapeHtml(rawAlt)}"${titleAttr} loading="lazy" />`
      );
      return `\u0000IMG${idx}\u0000`;
    });

    // 保护反斜杠转义符号（如 \* \! \# 等）
    const escTokens = [];
    text = text.replace(/\\([\\`*_{}[\]()#+\-.!~^=])/g, (_, ch) => {
      const idx = escTokens.length;
      escTokens.push(escapeHtml(ch));
      return `\u0000ESC${idx}\u0000`;
    });

    text = escapeHtml(text);

    // 超链接 [label](url)
    text = text.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_, label, href, title) => {
      const safeHref = sanitizeUrl(href);
      const titleAttr = title ? ` title="${title}"` : "";
      return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer"${titleAttr}>${label}</a>`;
    });

    // 粗斜体 / 粗体 / 斜体 / 删除线 / 经典标红 / 荧光高亮 / 上标 / 下标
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
    text = text.replace(/==([^=\n]+)==/g, "<mark>$1</mark>");
    text = text.replace(/\^([^\s^](?:[^^\n]*?[^\s^])?)\^/g, "<sup>$1</sup>");
    text = text.replace(/(?<!~)~([^\s~](?:[^~\n]*?[^\s~])?)~(?!~)/g, "<sub>$1</sub>");

    text = text.replace(/\u0000IMG(\d+)\u0000/g, (_, idx) => mediaTokens[Number(idx)] || "");
    text = text.replace(/\u0000ESC(\d+)\u0000/g, (_, idx) => escTokens[Number(idx)] || "");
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

  function getLineIndent(line) {
    const m = line.match(/^([ \t]*)/);
    if (!m) return 0;
    return m[1].replace(/\t/g, "  ").length;
  }

  function matchListMarker(line) {
    const taskMatch = line.match(/^([ \t]*)[-*+]\s+\[([ xX])\]\s*(.*)$/);
    if (taskMatch) {
      return {
        type: "task",
        indent: taskMatch[1].replace(/\t/g, "  ").length,
        checked: taskMatch[2].toLowerCase() === "x",
        text: taskMatch[3],
      };
    }
    const ulMatch = line.match(/^([ \t]*)[-*+]\s+(.*)$/);
    if (ulMatch) {
      return {
        type: "ul",
        indent: ulMatch[1].replace(/\t/g, "  ").length,
        text: ulMatch[2],
      };
    }
    const olMatch = line.match(/^([ \t]*)\d+\.\s+(.*)$/);
    if (olMatch) {
      return {
        type: "ol",
        indent: olMatch[1].replace(/\t/g, "  ").length,
        text: olMatch[2],
      };
    }
    return null;
  }

  function renderNestedListHtml(items, blockAttrs) {
    let html = "";
    const stack = []; // { tag, isTask, indent, hasOpenLi }

    function closeListLevel() {
      const top = stack.pop();
      if (!top) return;
      if (top.hasOpenLi) html += "</li>";
      html += `</${top.tag}>`;
    }

    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      const tag = item.type === "ol" ? "ol" : "ul";
      const isTask = item.type === "task";

      while (stack.length > 0 && item.indent < stack[stack.length - 1].indent) {
        closeListLevel();
      }

      if (
        stack.length === 0 ||
        item.indent > stack[stack.length - 1].indent ||
        stack[stack.length - 1].tag !== tag
      ) {
        if (stack.length > 0 && item.indent === stack[stack.length - 1].indent && stack[stack.length - 1].tag !== tag) {
          closeListLevel();
        }
        const isRoot = stack.length === 0;
        const attrs = isRoot ? ` ${blockAttrs}` : "";
        const cls = isTask ? ' class="task-list"' : "";
        html += `<${tag}${cls}${attrs}>`;
        stack.push({ tag, isTask, indent: item.indent, hasOpenLi: false });
      } else if (stack[stack.length - 1].hasOpenLi) {
        html += "</li>";
        stack[stack.length - 1].hasOpenLi = false;
      }

      const contHtml = item.continuations.length
        ? item.continuations
            .map((c) => `<br /><span class="md-src-line" data-line="${c.line}">${renderInline(c.text)}</span>`)
            .join("")
        : "";

      if (isTask) {
        html +=
          `<li class="task-item${item.checked ? " done" : ""}" data-line="${item.line}">` +
            `<input type="checkbox" class="task-checkbox" data-line="${item.line}" ${item.checked ? "checked" : ""} />` +
            `<span class="task-text">${renderInline(item.text)}${contHtml}</span>`;
      } else {
        html += `<li data-line="${item.line}">${renderInline(item.text)}${contHtml}`;
      }
      stack[stack.length - 1].hasOpenLi = true;
    }

    while (stack.length > 0) {
      closeListLevel();
    }
    return html;
  }

  function parseMarkdownBlocks(source) {
    const lines = source.replace(/\r\n?/g, "\n").split("\n");
    const blocks = [];
    const toc = [];
    const docKey = state.activeDoc && state.activeDoc.realPath ? state.activeDoc.realPath : "";
    let i = 0;

    function pushBlock(startLine, endLine, rawSlice, buildHtml, headingId = "") {
      const contentHash = hashString(`${docKey}\u0001${rawSlice}`);
      const blockAttrs = `data-start-line="${startLine}" data-end-line="${endLine}" data-block-hash="${contentHash}"`;
      blocks.push({
        startLine,
        endLine,
        contentHash,
        headingId,
        html: buildHtml(blockAttrs),
      });
    }

    while (i < lines.length) {
      const line = lines[i];

      if (/^\s*$/.test(line)) {
        i++;
        continue;
      }

      const startLine = i;

      // 1. 围栏代码块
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
        const endLine = i - 1;
        const rawCode = codeLines.join("\n");
        const encoded = encodeURIComponent(rawCode);
        const rawSlice = lines.slice(startLine, i).join("\n");
        pushBlock(startLine, endLine, rawSlice, (attrs) =>
          `<div class="code-block-wrap" ${attrs}>` +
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
        const plainText = rawText.replace(/[*_`~=\[\]()!]/g, "").trim();
        const id = `heading-${toc.length}`;
        toc.push({ id, level, text: plainText, line: startLine });
        pushBlock(
          startLine,
          startLine,
          line,
          (attrs) => `<h${level} id="${id}" data-line="${startLine}" ${attrs}>${renderInline(rawText)}</h${level}>`,
          id
        );
        i++;
        continue;
      }

      // 3. 分割线
      if (/^\s*(?:[-*_]\s*){3,}$/.test(line)) {
        pushBlock(startLine, startLine, line, (attrs) => `<hr data-line="${startLine}" ${attrs} />`);
        i++;
        continue;
      }

      // 4. 表格
      if (line.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        const headerLineIdx = i;
        const headers = splitTableRow(line);
        const aligns = splitTableRow(lines[i + 1]).map((cell) => {
          if (cell.startsWith(":") && cell.endsWith(":")) return "center";
          if (cell.endsWith(":")) return "right";
          return "left";
        });
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].includes("|") && !/^\s*$/.test(lines[i])) {
          rows.push({ line: i, cells: splitTableRow(lines[i]) });
          i++;
        }
        const endLine = i - 1;
        const rawSlice = lines.slice(startLine, i).join("\n");
        pushBlock(startLine, endLine, rawSlice, (attrs) => {
          let tableHtml = `<div class="table-wrap" ${attrs}><table><thead><tr data-line="${headerLineIdx}">`;
          headers.forEach((h, idx) => {
            const al = aligns[idx] || "left";
            tableHtml += `<th style="text-align:${al}">${renderInline(h)}</th>`;
          });
          tableHtml += `</tr></thead><tbody>`;
          rows.forEach((r) => {
            tableHtml += `<tr data-line="${r.line}">`;
            headers.forEach((_, idx) => {
              const al = aligns[idx] || "left";
              tableHtml += `<td style="text-align:${al}">${renderInline(r.cells[idx] || "")}</td>`;
            });
            tableHtml += `</tr>`;
          });
          tableHtml += `</tbody></table></div>`;
          return tableHtml;
        });
        continue;
      }

      // 5. 引用块与五种中文提示卡片
      if (/^\s*>\s?/.test(line)) {
        const quoteItems = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          quoteItems.push({ line: i, text: lines[i].replace(/^\s*>\s?/, "") });
          i++;
        }
        const endLine = i - 1;
        const rawSlice = lines.slice(startLine, i).join("\n");
        const calloutMatch =
          quoteItems[0] && quoteItems[0].text.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/i);
        if (calloutMatch) {
          const typeKey = calloutMatch[1].toUpperCase();
          const typeMap = {
            NOTE: "备忘说明",
            TIP: "灵感小贴士",
            IMPORTANT: "重要提示",
            WARNING: "需要注意",
            CAUTION: "特别留意",
          };
          const label = typeMap[typeKey] || "提示";
          const innerBody = quoteItems
            .slice(1)
            .map((q) => (q.text.trim() ? `<p data-line="${q.line}">${renderInline(q.text)}</p>` : ""))
            .join("");
          pushBlock(
            startLine,
            endLine,
            rawSlice,
            (attrs) =>
              `<div class="callout callout-${typeKey.toLowerCase()}" ${attrs}>` +
                `<div class="callout-title" data-line="${quoteItems[0].line}">${label}</div>${innerBody}` +
              `</div>`
          );
        } else {
          const innerBody = quoteItems
            .map((q) => (q.text.trim() ? `<p data-line="${q.line}">${renderInline(q.text)}</p>` : ""))
            .join("");
          pushBlock(startLine, endLine, rawSlice, (attrs) => `<blockquote ${attrs}>${innerBody}</blockquote>`);
        }
        continue;
      }

      // 6. 无序 / 有序 / 待办列表（完整支持多级嵌套与续行缩进）
      const firstList = matchListMarker(line);
      if (firstList) {
        const listItems = [];
        while (i < lines.length) {
          const cur = lines[i];
          if (/^\s*$/.test(cur)) break;
          const m = matchListMarker(cur);
          if (m) {
            listItems.push({ ...m, line: i, continuations: [] });
            i++;
            continue;
          }
          // 列表项下方的缩进续行（例如「- **自由美学**\n  自由选择日夜模式...」）
          if (listItems.length > 0 && getLineIndent(cur) >= 2 && !/^\s*(#{1,6}\s+|>\s?|(`{3,}|~{3,})|(?:[-*_]\s*){3,}$)/.test(cur)) {
            listItems[listItems.length - 1].continuations.push({ line: i, text: cur.trim() });
            i++;
            continue;
          }
          break;
        }
        const endLine = i - 1;
        const rawSlice = lines.slice(startLine, i).join("\n");
        pushBlock(startLine, endLine, rawSlice, (attrs) => renderNestedListHtml(listItems, attrs));
        continue;
      }

      // 7. 普通段落（多行段落保留逐行 data-line 映射，定位精准到具体哪一行）
      const paraItems = [];
      while (
        i < lines.length &&
        !/^\s*$/.test(lines[i]) &&
        !/^\s*(#{1,6}\s+|[-*+]\s+|\d+\.\s+|>\s?|(`{3,}|~{3,})|(?:[-*_]\s*){3,}$)/.test(lines[i]) &&
        !(lines[i].includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        paraItems.push({ line: i, text: lines[i] });
        i++;
      }
      if (paraItems.length > 0) {
        const endLine = i - 1;
        const rawSlice = lines.slice(startLine, i).join("\n");
        pushBlock(startLine, endLine, rawSlice, (attrs) => {
          if (paraItems.length === 1) {
            return `<p data-line="${paraItems[0].line}" ${attrs}>${renderInline(paraItems[0].text)}</p>`;
          }
          const inner = paraItems
            .map((p) => `<span class="md-src-line" data-line="${p.line}">${renderInline(p.text)}</span>`)
            .join("<br />");
          return `<p ${attrs}>${inner}</p>`;
        });
      }
    }

    return { blocks, toc };
  }

  // 块级增量 DOM 补丁器：仅替换发生变化的块，未改动的图片/表格/段落零重建、零闪烁
  const blockTemplate = document.createElement("template");

  function createBlockElement(html) {
    blockTemplate.innerHTML = html;
    return blockTemplate.content.firstElementChild;
  }

  function shiftBlockLineOffsets(el, delta) {
    if (!delta) return;
    if (el.dataset.startLine !== undefined) {
      el.dataset.startLine = String(Number(el.dataset.startLine) + delta);
    }
    if (el.dataset.endLine !== undefined) {
      el.dataset.endLine = String(Number(el.dataset.endLine) + delta);
    }
    if (el.dataset.line !== undefined) {
      el.dataset.line = String(Number(el.dataset.line) + delta);
    }
    const children = el.querySelectorAll("[data-line]");
    for (let k = 0; k < children.length; k++) {
      children[k].dataset.line = String(Number(children[k].dataset.line) + delta);
    }
  }

  function patchPreviewDom(blocks) {
    const container = els.previewContent;
    if (blocks.length === 0) {
      if (container.dataset.empty !== "1") {
        container.dataset.empty = "1";
        container.innerHTML = `<p style="color:var(--md-on-surface-muted);opacity:0.7;">这里还是一片空白，开始写下你的第一行灵感吧……</p>`;
      }
      return;
    }

    if (container.dataset.empty === "1") {
      delete container.dataset.empty;
      container.innerHTML = "";
    }

    const oldNodes = Array.from(container.children);
    let head = 0;
    let oldTail = oldNodes.length - 1;
    let newTail = blocks.length - 1;

    // 1. 复用前缀未变块
    while (head <= oldTail && head <= newTail) {
      const node = oldNodes[head];
      const blk = blocks[head];
      if (node.dataset.blockHash === blk.contentHash) {
        const delta = blk.startLine - Number(node.dataset.startLine || 0);
        if (delta) shiftBlockLineOffsets(node, delta);
        if (blk.headingId && node.id !== blk.headingId) node.id = blk.headingId;
        head++;
      } else {
        break;
      }
    }

    // 2. 复用后缀未变块（插入或删除段落时，后面的图片和长段落完全不动）
    while (oldTail >= head && newTail >= head) {
      const node = oldNodes[oldTail];
      const blk = blocks[newTail];
      if (node.dataset.blockHash === blk.contentHash) {
        const delta = blk.startLine - Number(node.dataset.startLine || 0);
        if (delta) shiftBlockLineOffsets(node, delta);
        if (blk.headingId && node.id !== blk.headingId) node.id = blk.headingId;
        oldTail--;
        newTail--;
      } else {
        break;
      }
    }

    // 3. 仅就地修补中间差异片段
    const anchor = oldNodes[oldTail + 1] || null;
    const oldSliceLen = oldTail - head + 1;
    const newSliceLen = newTail - head + 1;
    const commonLen = Math.min(oldSliceLen, newSliceLen);

    for (let k = 0; k < commonLen; k++) {
      const nextEl = createBlockElement(blocks[head + k].html);
      if (nextEl) oldNodes[head + k].replaceWith(nextEl);
    }
    for (let k = commonLen; k < oldSliceLen; k++) {
      oldNodes[head + k].remove();
    }
    if (newSliceLen > commonLen) {
      const frag = document.createDocumentFragment();
      for (let k = commonLen; k < newSliceLen; k++) {
        const nextEl = createBlockElement(blocks[head + k].html);
        if (nextEl) frag.appendChild(nextEl);
      }
      container.insertBefore(frag, anchor);
    }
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
    markLineLayoutDirty();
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
    markLineLayoutDirty();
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
    if (mode !== "split") {
      hideSyncLocateBtn();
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
        }, () => markLineLayoutDirty());
      });
      els.resizerSplit.addEventListener("dblclick", () => {
        state.prefs.splitRatio = 50;
        applyLayoutSizes();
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
  // 3. 帧合并增量渲染、轻量化统计、行布局索引与悬停对齐引擎
  // ========================================================================
  function updateStats(text) {
    let chineseChars = 0;
    let englishWords = 0;
    let inWord = false;
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      if (code >= 0x4e00 && code <= 0x9fa5) {
        chineseChars++;
        inWord = false;
      } else if (
        (code >= 48 && code <= 57) ||
        (code >= 65 && code <= 90) ||
        (code >= 97 && code <= 122) ||
        code === 95
      ) {
        if (!inWord) {
          englishWords++;
          inWord = true;
        }
      } else {
        inWord = false;
      }
    }
    const total = chineseChars + englishWords;
    const mins = Math.max(1, Math.ceil(total / 320));
    els.statWords.textContent = `${total} 字`;
    els.statReadTime.textContent = `约 ${mins} 分钟阅读`;
  }

  function scheduleStatsUpdate() {
    clearTimeout(state.statsTimer);
    state.statsTimer = setTimeout(() => {
      updateStats(els.editorTextarea.value);
    }, 110);
  }

  function renderPreviewAndTocNow() {
    if (state.renderRafId) {
      cancelAnimationFrame(state.renderRafId);
      state.renderRafId = 0;
    }
    const text = els.editorTextarea.value;
    const { blocks, toc } = parseMarkdownBlocks(text);
    patchPreviewDom(blocks);

    // 仅在大纲标题实际变化时才更新右侧目录 DOM
    const tocSig = toc.map((t) => `${t.id}:${t.level}:${t.line}:${t.text}`).join("\u0001");
    if (tocSig !== state.lastTocSignature) {
      state.lastTocSignature = tocSig;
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
    }
  }

  function scheduleRender(immediate = false) {
    if (immediate) {
      clearTimeout(state.statsTimer);
      renderPreviewAndTocNow();
      updateStats(els.editorTextarea.value);
      return;
    }
    if (!state.renderRafId) {
      state.renderRafId = requestAnimationFrame(() => {
        state.renderRafId = 0;
        renderPreviewAndTocNow();
      });
    }
    scheduleStatsUpdate();
  }

  // ---- 惰性行布局索引（打字时零开销，悬停定位时一次测量并缓存） ----
  let lineMirrorEl = null;

  function markLineLayoutDirty() {
    state.lineLayoutDirty = true;
    hideSyncLocateBtn();
  }

  function hideSyncLocateBtn() {
    state.hoverLocateLine = -1;
    if (els.syncLocateBtn) {
      els.syncLocateBtn.classList.remove("visible");
    }
  }

  function ensureLineLayoutIndex() {
    const ta = els.editorTextarea;
    if (
      !state.lineLayoutDirty &&
      state.lineLayoutCache &&
      state.lineLayoutCache.clientWidth === ta.clientWidth
    ) {
      return state.lineLayoutCache;
    }

    if (!lineMirrorEl) {
      lineMirrorEl = document.createElement("div");
      lineMirrorEl.setAttribute("aria-hidden", "true");
      Object.assign(lineMirrorEl.style, {
        position: "fixed",
        top: "-99999px",
        left: "-99999px",
        visibility: "hidden",
        pointerEvents: "none",
        boxSizing: "border-box",
        border: "none",
        margin: "0",
        whiteSpace: "pre-wrap",
        wordBreak: "break-word",
        overflowWrap: "break-word",
      });
      document.body.appendChild(lineMirrorEl);
    }

    const cs = window.getComputedStyle(ta);
    const padLeft = parseFloat(cs.paddingLeft) || 0;
    const padRight = parseFloat(cs.paddingRight) || 0;
    const fontSize = parseFloat(cs.fontSize) || 16;
    const parsedLH = parseFloat(cs.lineHeight);
    const singleLineHeight = Number.isFinite(parsedLH) ? parsedLH : fontSize * 1.82;
    const clientWidth = ta.clientWidth;
    const contentWidth = Math.max(20, clientWidth - padLeft - padRight);

    lineMirrorEl.style.width = `${clientWidth}px`;
    lineMirrorEl.style.paddingTop = cs.paddingTop;
    lineMirrorEl.style.paddingRight = cs.paddingRight;
    lineMirrorEl.style.paddingBottom = cs.paddingBottom;
    lineMirrorEl.style.paddingLeft = cs.paddingLeft;
    lineMirrorEl.style.fontFamily = cs.fontFamily;
    lineMirrorEl.style.fontSize = cs.fontSize;
    lineMirrorEl.style.fontWeight = cs.fontWeight;
    lineMirrorEl.style.letterSpacing = cs.letterSpacing;
    lineMirrorEl.style.lineHeight = cs.lineHeight;
    lineMirrorEl.style.tabSize = cs.tabSize || "2";

    const rawLines = ta.value.replace(/\r\n?/g, "\n").split("\n");
    const frag = document.createDocumentFragment();
    const rowNodes = new Array(rawLines.length);

    for (let idx = 0; idx < rawLines.length; idx++) {
      const div = document.createElement("div");
      const span = document.createElement("span");
      const text = rawLines[idx];
      span.textContent = text.length > 0 ? text : "\u200b";
      div.appendChild(span);
      frag.appendChild(div);
      rowNodes[idx] = { div, span, isEmpty: text.trim().length === 0 };
    }

    lineMirrorEl.textContent = "";
    lineMirrorEl.appendChild(frag);

    const metrics = new Array(rawLines.length);
    for (let idx = 0; idx < rowNodes.length; idx++) {
      const { div, span, isEmpty } = rowNodes[idx];
      const top = div.offsetTop;
      const height = Math.max(singleLineHeight * 0.85, div.offsetHeight);
      const isWrapped = height > singleLineHeight * 1.35;
      const textWidth = isEmpty
        ? 0
        : isWrapped
          ? contentWidth
          : Math.min(contentWidth, span.offsetWidth);
      metrics[idx] = {
        lineIdx: idx,
        top,
        height,
        textLeft: padLeft,
        textRight: padLeft + textWidth,
        isEmpty,
      };
    }

    state.lineLayoutCache = {
      lines: metrics,
      padLeft,
      padRight,
      singleLineHeight,
      clientWidth,
    };
    state.lineLayoutDirty = false;
    return state.lineLayoutCache;
  }

  function findLineAtContentY(cache, contentY) {
    const lines = cache.lines;
    let lo = 0;
    let hi = lines.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const m = lines[mid];
      if (contentY < m.top) {
        hi = mid - 1;
      } else if (contentY >= m.top + m.height) {
        lo = mid + 1;
      } else {
        return m;
      }
    }
    return null;
  }

  function updateHoverLocateFromEvent(clientX, clientY, target) {
    if (state.prefs.mode !== "split" || !els.syncLocateBtn) {
      hideSyncLocateBtn();
      return;
    }
    if (target && target.closest && target.closest("#syncLocateBtn")) {
      return;
    }

    const paneRect = els.editorPane.getBoundingClientRect();
    const relX = clientX - paneRect.left;
    const relY = clientY - paneRect.top;
    const ta = els.editorTextarea;
    if (relY < 0 || relY > paneRect.height || relX < 0 || relX > ta.clientWidth - 2) {
      hideSyncLocateBtn();
      return;
    }

    const cache = ensureLineLayoutIndex();
    const contentY = relY + ta.scrollTop;
    const lineInfo = findLineAtContentY(cache, contentY);
    if (!lineInfo || lineInfo.isEmpty) {
      hideSyncLocateBtn();
      return;
    }

    const isInRightBlank = relX > lineInfo.textRight + 6 && relX <= cache.clientWidth - 2;
    const isInLeftBlank = relX >= 2 && relX < lineInfo.textLeft - 4;
    if (!isInRightBlank && !isInLeftBlank) {
      hideSyncLocateBtn();
      return;
    }

    const visualTop = lineInfo.top - ta.scrollTop;
    const firstRowHeight = Math.min(lineInfo.height, cache.singleLineHeight);
    const btnTop = visualTop + Math.max(0, (firstRowHeight - 28) / 2);
    if (btnTop < 2 || btnTop > paneRect.height - 30) {
      hideSyncLocateBtn();
      return;
    }

    const side = isInLeftBlank ? "left" : "right";
    const btnLeft =
      side === "left"
        ? Math.max(6, lineInfo.textLeft - 34)
        : Math.max(lineInfo.textRight + 8, cache.clientWidth - 38);

    state.hoverLocateLine = lineInfo.lineIdx;
    state.hoverLocateSide = side;
    els.syncLocateBtn.style.top = `${Math.round(btnTop)}px`;
    els.syncLocateBtn.style.left = `${Math.round(btnLeft)}px`;
    els.syncLocateBtn.classList.add("visible");
  }

  function cancelPreviewScrollAnimation() {
    if (state.previewScrollAnimId) {
      cancelAnimationFrame(state.previewScrollAnimId);
      state.previewScrollAnimId = 0;
    }
  }

  function animatePreviewScrollTo(targetScrollTop, durationMs = 190) {
    cancelPreviewScrollAnimation();
    const pane = els.previewPane;
    const startScrollTop = pane.scrollTop;
    const diff = targetScrollTop - startScrollTop;
    if (Math.abs(diff) < 1) {
      pane.scrollTop = targetScrollTop;
      return;
    }
    const startTime = performance.now();
    function step(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // 迅捷利落的 cubic-out 缓动
      const eased = 1 - Math.pow(1 - t, 3);
      pane.scrollTop = startScrollTop + diff * eased;
      if (t < 1) {
        state.previewScrollAnimId = requestAnimationFrame(step);
      } else {
        state.previewScrollAnimId = 0;
      }
    }
    state.previewScrollAnimId = requestAnimationFrame(step);
  }

  function findPreviewTargetForLine(lineIdx) {
    const exact = els.previewContent.querySelector(`[data-line="${lineIdx}"]`);
    if (exact) return exact;

    const blocks = els.previewContent.querySelectorAll("[data-start-line]");
    let fallbackBefore = null;
    for (let k = 0; k < blocks.length; k++) {
      const el = blocks[k];
      const s = Number(el.dataset.startLine);
      const e = Number(el.dataset.endLine);
      if (lineIdx >= s && lineIdx <= e) return el;
      if (s <= lineIdx) fallbackBefore = el;
    }
    return fallbackBefore || blocks[0] || null;
  }

  function triggerLocateToLine(lineIdx) {
    if (lineIdx < 0 || state.prefs.mode !== "split") return;
    // 确保预览 DOM 已完成最新帧渲染
    if (state.renderRafId) {
      renderPreviewAndTocNow();
    }

    const cache = ensureLineLayoutIndex();
    const lineInfo = cache.lines[lineIdx];
    if (!lineInfo) return;

    const targetEl = findPreviewTargetForLine(lineIdx);
    if (!targetEl) return;

    const ta = els.editorTextarea;
    const visualTopInPane = lineInfo.top - ta.scrollTop;
    const previewRect = els.previewPane.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();
    const targetContentTop = targetRect.top - previewRect.top + els.previewPane.scrollTop;

    // 若定位到代码块内部某行，按行比例顺滑微调上沿位置
    let innerOffset = 0;
    if (targetEl.classList.contains("code-block-wrap")) {
      const startL = Number(targetEl.dataset.startLine);
      const endL = Number(targetEl.dataset.endLine);
      if (endL > startL && lineIdx > startL) {
        const preEl = targetEl.querySelector("pre");
        if (preEl) {
          const preTopInWrap = preEl.getBoundingClientRect().top - targetRect.top;
          const codeLineCount = Math.max(1, endL - startL - 1);
          const frac = Math.min(1, Math.max(0, (lineIdx - startL - 1) / codeLineCount));
          innerOffset = preTopInWrap + frac * Math.max(0, preEl.clientHeight - 24);
        }
      }
    }

    // 精确对齐上沿水平位置：targetContentTop - desiredScrollTop === visualTopInPane
    const rawDesired = targetContentTop + innerOffset - visualTopInPane;
    const maxScroll = Math.max(0, els.previewPane.scrollHeight - els.previewPane.clientHeight);
    const desiredScrollTop = Math.max(0, Math.min(maxScroll, rawDesired));
    animatePreviewScrollTo(desiredScrollTop, 185);

    // 双边同步触发 0.5 秒淡主题色高亮特效
    clearTimeout(state.locateFlashTimer);
    els.previewContent
      .querySelectorAll(".locate-highlight")
      .forEach((node) => node.classList.remove("locate-highlight"));

    if (els.editorLineFlash) {
      const flash = els.editorLineFlash;
      flash.classList.remove("flashing");
      flash.style.left = `${Math.max(4, cache.padLeft - 6)}px`;
      flash.style.width = `${Math.max(40, cache.clientWidth - cache.padLeft - cache.padRight + 12)}px`;
      flash.style.top = `${visualTopInPane - 2}px`;
      flash.style.height = `${lineInfo.height + 4}px`;
      void flash.offsetWidth;
      flash.classList.add("flashing");
    }

    void targetEl.offsetWidth;
    targetEl.classList.add("locate-highlight");

    state.locateFlashTimer = setTimeout(() => {
      if (els.editorLineFlash) els.editorLineFlash.classList.remove("flashing");
      targetEl.classList.remove("locate-highlight");
    }, 520);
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
      document.title = `• ${doc.name} — TMDkit`;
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

    document.title = `${doc.isDirty ? "• " : ""}${doc.name} — TMDkit`;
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
    clearTimeout(state.persistTimer);
    state.persistTimer = null;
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

  function schedulePersistDrafts() {
    clearTimeout(state.persistTimer);
    state.persistTimer = setTimeout(() => {
      persistDraftsToLocalStorage();
    }, 450);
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

  async function fetchBundledReadme() {
    if (state.hasLocalBridge) {
      try {
        const res = await fetch("/api/readme");
        const data = await res.json();
        if (data && data.ok && typeof data.content === "string") {
          return {
            name: data.name || "README.md",
            content: data.content,
            realPath: data.path || null,
            createdAt: data.ctime || data.mtime || Date.now(),
            updatedAt: data.mtime || Date.now(),
            lastSavedAt: data.mtime || Date.now(),
          };
        }
      } catch {
        // 降级到内置副本
      }
    }
    const now = Date.now();
    return {
      name: "README.md",
      content: FALLBACK_README_MD,
      realPath: null,
      createdAt: now,
      updatedAt: now,
      lastSavedAt: null,
    };
  }

  async function loadInitialDocs() {
    loadVirtualFolders();
    let migratedDirty = false;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_DOCS) || "[]");
      if (Array.isArray(saved) && saved.length > 0) {
        const validFolderIds = new Set(state.virtualFolders.map((f) => f.id));
        state.drafts = saved.map((d) => {
          let nextId = d.id;
          let nextName = d.name;
          let nextContent = d.content;
          let nextRealPath = d.realPath || null;

          // 未修改过的旧版示范指南自动升级为全新语法速查词典
          if (
            !nextRealPath &&
            (nextId === "builtin-guide" || nextName === "MD工作台排版示范指南.md") &&
            typeof nextContent === "string" &&
            nextContent.startsWith("# 欢迎来到「MD工作台」")
          ) {
            nextId = "builtin-syntax-dict";
            nextName = "Markdown语法速查词典.md";
            nextContent = SYNTAX_DICTIONARY_MD;
            migratedDirty = true;
          }

          return {
            ...d,
            id: nextId,
            name: nextName,
            content: nextContent,
            createdAt: d.createdAt || d.updatedAt || Date.now(),
            lastSavedAt: d.lastSavedAt || (nextRealPath ? d.updatedAt : null),
            lastSavedAuto: Boolean(nextRealPath && state.prefs.autoSave),
            realPath: nextRealPath,
            virtualFolderId:
              d.virtualFolderId && validFolderIds.has(d.virtualFolderId)
                ? d.virtualFolderId
                : null,
            handle: null,
            isDirty: false,
            isFromFolder: false,
          };
        });
      }
    } catch {
      state.drafts = [];
    }

    // 首次下载打开：第一篇直接展示 README.md，第二篇提供完整 Markdown 语法速查词典
    if (state.drafts.length === 0) {
      const readmeInfo = await fetchBundledReadme();
      const now = Date.now();
      state.drafts.push(
        {
          id: "builtin-readme",
          name: readmeInfo.name,
          content: readmeInfo.content,
          createdAt: readmeInfo.createdAt,
          updatedAt: readmeInfo.updatedAt,
          lastSavedAt: readmeInfo.lastSavedAt,
          lastSavedAuto: Boolean(readmeInfo.realPath && state.prefs.autoSave),
          realPath: readmeInfo.realPath,
          virtualFolderId: null,
          handle: null,
          isDirty: false,
          isFromFolder: false,
        },
        {
          id: "builtin-syntax-dict",
          name: "Markdown语法速查词典.md",
          content: SYNTAX_DICTIONARY_MD,
          createdAt: now,
          updatedAt: now,
          lastSavedAt: null,
          lastSavedAuto: false,
          realPath: null,
          virtualFolderId: null,
          handle: null,
          isDirty: false,
          isFromFolder: false,
        }
      );
      persistDraftsToLocalStorage();
    } else {
      if (migratedDirty) {
        persistDraftsToLocalStorage();
      }
      // 若首篇文档已关联硬盘路径，启动时顺手拉取硬盘最新内容
      const firstDoc = state.drafts[0];
      if (firstDoc && firstDoc.realPath && state.hasLocalBridge) {
        try {
          const fresh = await apiPost("/api/read-file", { path: firstDoc.realPath });
          if (fresh && fresh.ok) {
            firstDoc.content = fresh.content;
            firstDoc.name = fresh.name;
            firstDoc.updatedAt = fresh.mtime || firstDoc.updatedAt;
          }
        } catch {
          // 保留本地缓存
        }
      }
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
    state.lastTocSignature = "";
    markLineLayoutDirty();
    cancelPreviewScrollAnimation();
    initHistoryForDoc(doc);
    updateSlotBadge();
    scheduleRender(true);
    updateSaveChip();
    renderFileList();
    els.editorTextarea.scrollTop = 0;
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
      showToast("请双击「TMDkit.vbs」启动以使用本地目录直连功能");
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
      showToast("请通过「TMDkit.vbs」启动以使用复制文件对象功能");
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
      showToast("请通过「TMDkit.vbs」启动以打开资源管理器");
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
    const { blocks } = parseMarkdownBlocks(els.editorTextarea.value);
    const html = blocks.map((b) => b.html).join("\n");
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
    markLineLayoutDirty();
    scheduleRender(skipScheduleHistory);
    updateSaveChip();
    updateActiveDocMetaInSidebar();
    if (!skipScheduleHistory) {
      scheduleTypingSnapshot();
    }
    updateHistoryButtons();

    // 仅对已落盘的硬盘文件执行自动覆盖保存；未存盘文稿以防抖方式静默暂存，避免每次敲字阻塞主线程
    clearTimeout(state.autoSaveTimer);
    if (doc) {
      if (state.prefs.autoSave && hasDiskLink(doc)) {
        state.autoSaveTimer = setTimeout(() => {
          saveCurrentDoc(false, true, true);
        }, 800);
      } else if (!doc.isFromFolder) {
        schedulePersistDrafts();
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
        const previewRect = els.previewPane.getBoundingClientRect();
        const headingRect = headingEl.getBoundingClientRect();
        const dest = Math.max(0, headingRect.top - previewRect.top + els.previewPane.scrollTop - 28);
        animatePreviewScrollTo(dest, 200);
      }
      const lineIdx = Number(btn.dataset.line);
      if (!Number.isNaN(lineIdx) && state.prefs.mode !== "read") {
        const lines = els.editorTextarea.value.split("\n");
        let offset = 0;
        for (let k = 0; k < lineIdx && k < lines.length; k++) {
          offset += lines[k].length + 1;
        }
        els.editorTextarea.focus({ preventScroll: true });
        els.editorTextarea.setSelectionRange(offset, offset);
        const cache = ensureLineLayoutIndex();
        const info = cache.lines[lineIdx];
        if (info) {
          els.editorTextarea.scrollTop = Math.max(0, info.top - 36);
        }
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
      savePrefs();
    });

    els.btnFontLarger.addEventListener("click", () => {
      state.prefs.fontSize = Math.min(22, state.prefs.fontSize + 1);
      applyPrefs();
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

      // Markdown 语法速查词典全局唯一，已存在则直接切换过去，绝不重复新建
      const existingDict = state.drafts.find(
        (d) =>
          d.id === "builtin-syntax-dict" ||
          d.id === "builtin-guide" ||
          d.name === "Markdown语法速查词典.md"
      );
      if (existingDict) {
        expandVirtualFolderOfDoc(existingDict);
        openDocObject(existingDict);
        showToast("已切换到 Markdown 语法速查词典");
        return;
      }

      const nowTs = Date.now();
      const dictDoc = {
        id: "builtin-syntax-dict",
        name: "Markdown语法速查词典.md",
        content: SYNTAX_DICTIONARY_MD,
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
      state.drafts.unshift(dictDoc);
      persistDraftsToLocalStorage();
      openDocObject(dictDoc);
      showToast("已打开 Markdown 语法速查词典");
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

    // 对照模式：左右滚动彻底解耦，悬停任意行外侧空白处浮现定位按钮，点击后双边半秒高亮并水平对齐上沿
    els.editorPane.addEventListener("mousemove", (e) => {
      if (state.prefs.mode !== "split") return;
      if (e.buttons !== 0) {
        hideSyncLocateBtn();
        return;
      }
      const cx = e.clientX;
      const cy = e.clientY;
      const target = e.target;
      if (state.hoverMoveRafId) return;
      state.hoverMoveRafId = requestAnimationFrame(() => {
        state.hoverMoveRafId = 0;
        updateHoverLocateFromEvent(cx, cy, target);
      });
    });

    els.editorPane.addEventListener("mouseleave", () => {
      hideSyncLocateBtn();
    });

    els.editorTextarea.addEventListener(
      "scroll",
      () => {
        hideSyncLocateBtn();
      },
      { passive: true }
    );

    if (els.syncLocateBtn) {
      els.syncLocateBtn.addEventListener("mousedown", (e) => {
        e.preventDefault();
      });
      els.syncLocateBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.hoverLocateLine >= 0) {
          triggerLocateToLine(state.hoverLocateLine);
        }
      });
    }

    // 用户手动滚轮或拖动预览区滚动条时，立刻交还控制权
    els.previewPane.addEventListener("wheel", cancelPreviewScrollAnimation, { passive: true });
    els.previewPane.addEventListener("mousedown", cancelPreviewScrollAnimation);
    els.previewPane.addEventListener("touchstart", cancelPreviewScrollAnimation, { passive: true });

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

    // 关闭窗口前防丢保护（先立刻冲刷暂存队列；仅在关闭自动保存且硬盘文件有未存改动时提醒）
    window.addEventListener("beforeunload", (e) => {
      if (state.persistTimer) {
        persistDraftsToLocalStorage();
      }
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

    window.addEventListener("resize", markLineLayoutDirty);
  }

  // ========================================================================
  // 8. 启动初始化
  // ========================================================================
  async function init() {
    migrateLegacyStorage();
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
    await loadInitialDocs();
    setupResizers();
    bindEvents();
    // 每 30 秒自动刷新顶栏“保存于 x 分钟前”相对时长
    setInterval(() => updateSaveChip(), 30000);
  }

  init();
})();
