# 换一个不带品牌的网址（GitHub Pages）

## 为什么换

原来的托管域名里带着工具品牌，改不了后缀，所以换到 GitHub Pages。

**现在已经完成，线上地址：** <https://jovannychen.github.io/consult-prep/>

下面保留当初的调研与步骤，供以后重新部署时参考。

## 实测：几条路在国内的可达性

测试地点上海，2026-11-30，只代表我这边的情况，不同网络可能不同。

| 域名 | 结果 |
|---|---|
| `xxx.github.io` | **通**，50–360 ms，比现在的域名还快 |
| `xxx.pages.dev` | 连不上 |
| `xxx.workers.dev` | 连不上 |
| `tinyurl.com` | 通，但短链只是转发，点开地址栏仍显示原域名 |
| `t.cn` | 通，同上，且需要微博账号 |

**短链解决不了这个问题**：它只是把长链接变短，用户点开之后地址栏里显示的依然是原域名。只有换托管或者反向代理才行。

## 推荐：GitHub Pages

域名会是 `https://你的用户名.github.io/consult-prep/`，干净，不含任何工具品牌。而且反正要传 GitHub，一步到位。

免费、自动 HTTPS、每次 `git push` 自动重新发布，不用手动构建。

### 前提

免费版 GitHub Pages 要求仓库是 **public**。

### 三步

**1. 推仓库**

```bash
cd consult-prep
git remote add origin git@github.com:你的用户名/consult-prep.git
git branch -M main
git push -u origin main
```

**2. 开 Pages**

仓库页 → Settings → Pages →
- Source 选 **Deploy from a branch**
- Branch 选 **main**，目录选 **/ (root)**
- Save

**3. 等一分钟**

访问 `https://你的用户名.github.io/consult-prep/`

第一次发布要等 1–2 分钟，页面会显示 "Your site is live at ..."。

## 已经做好的适配

GitHub Pages 的项目站点部署在子路径 `/consult-prep/` 下，跟根目录部署不一样，容易出问题。已经在本地按同样结构验证过：

- 所有资源引用都是相对路径，子路径下正常加载
- `manifest.webmanifest` 的 `start_url` 改为 `./`，`scope` 为 `./`，Service Worker 作用域自动限定在 `/consult-prep/`
- 加了 `.nojekyll`，避免 GitHub 的 Jekyll 处理跳过文件
- 实测：8 个资料类型卡、OCR 识别、示例摘要生成全部正常，无 4xx

## 想用完全自己的域名（进阶）

买了域名之后（比如 `huizhenqian.com`），两条路：

**A. 直接绑定到 GitHub Pages**（简单）
仓库 Settings → Pages → Custom domain 填域名，然后在域名商那里加 DNS 记录：
- `CNAME` 记录，值 `你的用户名.github.io`

**B. Cloudflare Worker 反向代理**（可以把源站也藏起来）
免费的 `workers.dev` 不能用作演示域名（国内连不上），所以这条路必须配自己的域名。

## 日常更新

改完代码直接推，Pages 会自动重新构建，通常 30–60 秒生效：

```bash
git add -A
git commit -m "改了什么"
git push
```

不需要手动重新发布，也不用进 Settings 点任何东西。
