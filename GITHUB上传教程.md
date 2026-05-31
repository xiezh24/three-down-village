# 把网站上传到 GitHub，仓库名叫“三下乡”

这份教程适合第一次使用 GitHub 的同学。你只要照着点就行。

## 第一步：打开 GitHub

1. 打开 https://github.com
2. 登录你的账号。
3. 如果没有账号，先注册一个。

## 第二步：新建仓库

1. 登录后，点击右上角的 `+`。
2. 选择 `New repository`。
3. 在 `Repository name` 里面填写：

```text
三下乡
```

4. 选择 `Public`，这样别人可以访问。
5. 不要勾选 `Add a README file`。
6. 点击绿色按钮 `Create repository`。

## 第三步：复制仓库地址

创建完成后，页面会出现一个地址，类似这样：

```text
https://github.com/你的用户名/三下乡.git
```

复制这个地址。

## 第四步：在本地连接远程仓库

打开 PowerShell，进入网站文件夹：

```powershell
cd "D:\HuaweiMoveData\Users\HUAWEI\Desktop\三下乡codex网站"
```

把下面命令里的地址换成你刚刚复制的地址：

```powershell
git remote add origin "https://github.com/你的用户名/三下乡.git"
git push -u origin main
```

如果 GitHub 让你登录，按提示登录即可。

## 第五步：打开 GitHub Pages

1. 进入你的 GitHub 仓库页面。
2. 点击 `Settings`。
3. 左侧找到 `Pages`。
4. `Source` 选择 `Deploy from a branch`。
5. `Branch` 选择 `main`。
6. 文件夹选择 `/root`。
7. 点击 `Save`。

等待 1 到 3 分钟，GitHub 会生成一个网址。这个网址就可以分享给别人。

## 注意

- 你要分享的是 GitHub Pages 生成的网址，不是 `localhost`。
- `localhost` 只能你自己电脑打开。
- 如果你看不懂 GitHub 的英文页面，可以把页面截图发给我，我告诉你点哪里。
