# 分享网站发布指南

这个项目是纯静态网站，不需要后端服务器。发布后，别人可以通过一个公网链接访问。

## 最快方式：Netlify Drop

1. 打开 https://app.netlify.com/drop
2. 将整个项目文件夹拖进去，或拖入 `dist\三下乡网站-share.zip` 解压后的文件夹。
3. 等待上传完成，Netlify 会生成一个公网网址。
4. 点击 `Site configuration` 可以修改网站名称，让链接更好记。

## GitHub Pages

1. 在 GitHub 新建一个公开仓库。
2. 上传本项目全部文件，确保 `index.html` 在仓库根目录。
3. 进入仓库 `Settings` -> `Pages`。
4. Source 选择 `Deploy from a branch`。
5. Branch 选择 `main`，Folder 选择 `/root`。
6. 保存后等待 1-3 分钟，GitHub 会生成分享链接。

## Vercel

1. 打开 https://vercel.com/new
2. 导入 GitHub 仓库，或上传本项目。
3. Framework Preset 选择 `Other`。
4. Build Command 留空。
5. Output Directory 留空或填写 `.`。
6. 点击 Deploy。

## 本地预览

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\server.ps1 -Port 8080
```

访问：

```text
http://localhost:8080/index.html
```

## 发布前确认

- `index.html` 必须在根目录。
- `assets/hero-volunteers.png` 必须一起上传。
- 不要只上传 HTML，否则图片和样式会丢失。
