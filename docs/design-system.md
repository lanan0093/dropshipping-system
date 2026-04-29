# 跨境电商无货源系统 UI 设计规范

## 美学方向：工业物流专业风

### 设计理念
以现代国际物流仓库为灵感，融合工业风的粗犷质感和专业 SaaS 的清晰功能性。设计语言体现"货物流动"和"全球连接"的核心概念。

### 核心特征
- **配色**：深炭黑 + 警示橙 + 仓储白
- **字体**：工业感标题 + 清晰正文
- **质感**：金属、混凝土、纸箱纹理暗示
- **动效**：机械精准、物流流动感

---

## 色彩系统

```css
:root {
  /* 主色 - 深炭黑（仓库夜空） */
  --ink: #0D1117;
  --ink-light: #161B22;
  --ink-lighter: #21262D;

  /* 强调色 - 警示橙（叉车安全色） */
  --hazard: #FF6B35;
  --hazard-dark: #E55A2B;
  --hazard-light: #FF8555;

  /* 辅助色 - 仓储蓝（货架标识） */
  --rack: #3B82F6;
  --rack-light: #60A5FA;

  /* 功能色 - 物流绿（通行/成功） */
  --go: #22C55E;
  --go-light: #4ADE80;

  /* 警示色 - 暂停红（叉车红灯） */
  --stop: #EF4444;
  --stop-light: #F87171;

  /* 中性色 - 纸箱棕、混凝土灰 */
  --cardboard: #92400E;
  --concrete: #78716C;
  --steel: #57534E;
  --dust: #A8A29E;

  /* 背景色 - 仓库地面 */
  --floor: #FAFAF9;
  --floor-dark: #F5F5F4;
  --marking: #E7E5E4;

  /* 文字色 */
  --text-primary: #1C1917;
  --text-secondary: #57534E;
  --text-tertiary: #78716C;
  --text-inverse: #FAFAF9;
}
```

---

## 字体系统

```css
:root {
  /* 标题字体 - 工业机械感 */
  --font-display: 'Bebas Neue', sans-serif;

  /* 正文字体 - 清晰易读 */
  --font-body: 'JetBrains Mono', 'SF Mono', monospace;

  /* 中文正文字体 */
  --font-chinese: 'Noto Sans SC', -apple-system, sans-serif;
}
```

### 字体大小层级

| 层级 | 大小 | 字重 | 用途 |
|------|------|------|------|
| Display | 48px | 400 | 页面大标题 |
| H1 | 32px | 700 | 页面标题 |
| H2 | 24px | 600 | 区块标题 |
| H3 | 20px | 600 | 卡片标题 |
| H4 | 16px | 600 | 小标题 |
| Body | 14px | 400 | 正文 |
| Small | 12px | 400 | 辅助文字 |
| Label | 11px | 600 | 标签（大写） |

---

## 间距系统

基于 8px 网格，体现工业标准化

```css
:root {
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;
  --space-2xl: 48px;
  --space-3xl: 64px;
}
```

---

## 组件规范

### 按钮

```css
/* 主按钮 - 叉车橙 */
.btn-primary {
  background: linear-gradient(135deg, var(--hazard) 0%, var(--hazard-dark) 100%);
  color: white;
  font-family: var(--font-body);
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  padding: 12px 24px;
  border: none;
  border-radius: 4px;
  position: relative;
  overflow: hidden;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 2px 8px rgba(255, 107, 53, 0.3);
}

.btn-primary::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
  transition: left 0.5s;
}

.btn-primary:hover::before {
  left: 100%;
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(255, 107, 53, 0.4);
}

/* 次按钮 - 仓储钢 */
.btn-secondary {
  background: var(--ink);
  color: var(--text-inverse);
  border: 1px solid var(--steel);
}

/* 幽灵按钮 */
.btn-ghost {
  background: transparent;
  border: 1px solid var(--marking);
  color: var(--text-primary);
}

/* 危险按钮 - 警示红 */
.btn-danger {
  background: var(--stop);
  color: white;
}
```

### 卡片

```css
.card {
  background: white;
  border: 1px solid var(--marking);
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  transition: all 0.2s ease;
}

.card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  border-color: var(--dust);
}

/* 数据卡片 - 带左上角标签 */
.card-data {
  position: relative;
  padding: var(--space-lg);
}

.card-data::before {
  content: attr(data-label);
  position: absolute;
  top: 0;
  left: 0;
  background: var(--hazard);
  color: white;
  font-family: var(--font-body);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 1px;
  text-transform: uppercase;
  padding: 4px 12px;
  border-radius: 8px 0 8px 0;
}
```

### 输入框

```css
.input-field {
  font-family: var(--font-body);
  border: 2px solid var(--marking);
  border-radius: 4px;
  padding: 12px 16px;
  transition: all 0.2s ease;
  background: white;
}

.input-field:focus {
  border-color: var(--hazard);
  outline: none;
  box-shadow: 0 0 0 3px rgba(255, 107, 53, 0.1);
}

/* 搜索框 - 带扫描线效果 */
.input-search {
  position: relative;
}

.input-search::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 16px;
  width: 2px;
  height: 16px;
  background: var(--hazard);
  transform: translateY(-50%);
  animation: scan 2s infinite;
}

@keyframes scan {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}
```

### 表格

```css
.table-logistics {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
}

.table-logistics th {
  background: var(--ink);
  color: var(--text-inverse);
  font-family: var(--font-body);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 16px;
  text-align: left;
}

.table-logistics td {
  padding: 16px;
  border-bottom: 1px solid var(--marking);
  font-family: var(--font-body);
}

.table-logistics tr:hover td {
  background: var(--floor-dark);
}

/* 行状态指示 */
.table-logistics tr.status-pending td:first-child {
  border-left: 3px solid var(--hazard);
}

.table-logistics tr.status-success td:first-child {
  border-left: 3px solid var(--go);
}

.table-logistics tr.status-error td:first-child {
  border-left: 3px solid var(--stop);
}
```

### 徽章/标签

```css
.badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 12px;
  font-family: var(--font-body);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.badge-pending {
  background: rgba(255, 107, 53, 0.1);
  color: var(--hazard);
}

.badge-shipped {
  background: rgba(34, 197, 94, 0.1);
  color: var(--go);
}

.badge-warning {
  background: rgba(239, 68, 68, 0.1);
  color: var(--stop);
}
```

---

## 动效规范

### 页面加载动画

```css
@keyframes slideInUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes conveyor {
  from { background-position: 0 0; }
  to { background-position: 40px 0; }
}

.animate-conveyor {
  background: repeating-linear-gradient(
    90deg,
    transparent,
    transparent 20px,
    var(--hazard) 20px,
    var(--hazard) 22px
  );
  animation: conveyor 1s linear infinite;
}
```

### 交互动效

```css
/* 按钮点击 */
.btn:active {
  transform: scale(0.98);
}

/* 卡片悬停 */
.card {
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.card:hover {
  transform: translateY(-2px);
}

/* 数据更新闪光 */
@keyframes valueFlash {
  0% { color: var(--text-primary); }
  50% { color: var(--hazard); }
  100% { color: var(--text-primary); }
}

.value-updated {
  animation: valueFlash 0.5s ease;
}
```

---

## 图标系统

使用 Lucide Icons，但采用工业风格描边

```css
.icon-logistics {
  stroke-width: 1.5;
  stroke-linecap: square;
}
```

推荐图标：
- Truck（运输）
- Package（包裹）
- Warehouse（仓库）
- ScanLine（扫描）
- Barcode（条码）
- ArrowRightLeft（物流）
- Globe（全球）
- Clock（时效）
- Shield（安全）
- AlertTriangle（警示）

---

## 页面布局

### 仪表盘布局

```
┌─────────────────────────────────────────────┐
│ HEADER: Logo | 店铺切换 | 通知 | 用户头像    │
├──────────┬──────────────────────────────────┤
│          │                                  │
│ SIDEBAR  │          MAIN CONTENT            │
│ 导航图标  │                                  │
│          │    ┌────────┬────────┐          │
│ - Dashboard  │  │ 数据卡  │ 数据卡  │          │
│ - 商品      │  └────────┴────────┘          │
│ - 订单      │                                  │
│ - 店铺      │    ┌──────────────────┐        │
│ - 统计      │    │     图表区域      │        │
│          │    └──────────────────┘        │
│          │                                  │
└──────────┴──────────────────────────────────┘
```

### 数据卡片样式

```css
.stat-card {
  background: white;
  border: 1px solid var(--marking);
  border-radius: 8px;
  padding: 24px;
  position: relative;
}

.stat-card__icon {
  width: 48px;
  height: 48px;
  background: var(--ink);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--hazard);
}

.stat-card__value {
  font-family: var(--font-display);
  font-size: 36px;
  color: var(--text-primary);
  margin-top: 16px;
}

.stat-card__label {
  font-family: var(--font-body);
  font-size: 12px;
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: 1px;
}

.stat-card__trend {
  position: absolute;
  top: 24px;
  right: 24px;
  font-family: var(--font-body);
  font-size: 12px;
  color: var(--go);
}
```

---

## 响应式断点

```css
:root {
  --bp-mobile: 480px;
  --bp-tablet: 768px;
  --bp-desktop: 1024px;
  --bp-wide: 1440px;
}
```

---

## 特殊效果

### 条码装饰元素

```css
.barcode-stripe {
  height: 40px;
  background: repeating-linear-gradient(
    90deg,
    var(--ink) 0px,
    var(--ink) 2px,
    transparent 2px,
    transparent 4px,
    var(--ink) 4px,
    var(--ink) 8px,
    transparent 8px,
    transparent 10px,
    var(--ink) 10px,
    var(--ink) 12px
  );
  opacity: 0.1;
}
```

### 警示条纹（危险/警告区域）

```css
.hazard-stripe {
  background: repeating-linear-gradient(
    45deg,
    var(--hazard),
    var(--hazard) 10px,
    var(--hazard-dark) 10px,
    var(--hazard-dark) 20px
  );
}
```

---

*设计规范 v1.0 - 工业物流专业风*
