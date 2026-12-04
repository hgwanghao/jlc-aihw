# GitHub 交付链路（注册 → 推送）

记录日期：2026-12-04
状态：**待你完成第 1 步（注册）**，其余链路我已预置好。

赛事硬性要求「GitHub 公开仓库 + 从项目启动起连续的 commit 记录」，因此仓库越早推上去越好。
本地已有 5 次真实提交，只差一个远程地址。

## 0. 为什么不能直接打开 github.com

本机 `github.com` 的 DNS 被污染：

```
github.com        -> 20.6.7.17       TCP 443 不通
api.github.com    -> 正常            通
codeload.github.com -> 正常          通
ssh.github.com:443 -> 正常           通
```

所以：**网页注册不行，但推送链路（SSH over 443）是通的**。我已按这个思路配好。

## 1. 注册账号（你来，约 5 分钟）

网页打不开，用下面任一方式：

**方式 A（推荐，零风险）**：手机开热点，电脑连热点后访问 <https://github.com> 注册。
移动网络的 DNS 通常没有被污染。

**方式 B**：用手机（不连 WiFi）直接打开 github.com 注册，注册完在电脑上推送即可。

**方式 C（需要管理员）**：改 `C:\Windows\System32\drivers\etc\hosts`，加一行

```
140.82.112.3 github.com
```

注意 GitHub 边缘 IP 会变，属临时方案，不推荐长期用。

注册时注意：

- 用户名用**纯英文**（会出现在仓库 URL 里），建议 `<拼音>-jlc` 这类可识别形式
- 邮箱用常用邮箱，需接收验证码
- 免费计划足够，公开仓库不限量

## 2. 密钥已经生成好了

我已在纯英文路径预生成 ed25519 密钥（中文路径会让 `ssh-keygen` 写公钥失败，实测踩过）：

```
私钥  D:\jlc\ssh\id_ed25519
公钥  D:\jlc\ssh\id_ed25519.pub
```

公钥内容（整行复制，一个字都不能少）：

```
ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIJ3GbFq4jcHx8YRM/OkIgtZqXf4Or6vTy5Pf++g5C4xN jlc-aihw
```

添加到账号：GitHub → 右上头像 → Settings → SSH and GPG keys → New SSH key
Title 填 `jlc-aihw`，Key 粘贴上面整行，Add SSH key。

## 3. SSH 走 443 端口（不用改 hosts、不用管理员）

配置文件 `D:\jlc\ssh\config`：

```
Host github.com
  HostName ssh.github.com
  Port 443
  User git
  IdentityFile D:/jlc/ssh/id_ed25519
  IdentitiesOnly yes
  StrictHostKeyChecking accept-new
  UserKnownHostsFile D:/jlc/ssh/known_hosts
```

验证（把 `<你的用户名>` 换成实际值）：

```powershell
ssh -F D:/jlc/ssh/config -T git@github.com
# 期望：Hi <你的用户名>! You've successfully authenticated, but GitHub does not provide shell access.
```

## 4. 建远程仓库并首次推送

在 GitHub 网页新建仓库，**不要勾选** Initialize with README（本地已有提交，勾选会冲突）。
仓库名建议 `jlc-aihw`，设为 Public。

然后：

```powershell
$git = "C:\Users\王浩\Documents\deepseek-harness\default-workspace\_tools\mingit\cmd\git.exe"
$env:GIT_CONFIG_GLOBAL = "C:\Users\王浩\Documents\deepseek-harness\default-workspace\_tools\gitconfig"
$env:GIT_SSH_COMMAND = "ssh -F D:/jlc/ssh/config"

cd C:\Users\王浩\Documents\deepseek-harness\default-workspace\jlc-aihw
& $git remote add origin git@github.com:<你的用户名>/jlc-aihw.git
& $git push -u origin main
```

推送成功后再改提交身份，让后续提交显示真实作者：

```powershell
& $git config user.name "<真实姓名>"
& $git config user.email "<GitHub 邮箱>"
```

历史里的占位作者 `王浩 <wanghao@localhost>` 若需一并修正（可选）：

```powershell
& $git rebase --root --exec "git commit --amend --no-edit --reset-author"
```

## 5. 每次提交的标准动作

```powershell
$git = "C:\Users\王浩\Documents\deepseek-harness\default-workspace\_tools\mingit\cmd\git.exe"
$env:GIT_CONFIG_GLOBAL = "C:\Users\王浩\Documents\deepseek-harness\default-workspace\_tools\gitconfig"
$env:GIT_SSH_COMMAND = "ssh -F D:/jlc/ssh/config"
cd C:\Users\王浩\Documents\deepseek-harness\default-workspace\jlc-aihw
& $git add -A
& $git commit -m "<类型>: <做了什么>"
& $git push
```

## 6. 清单

| 步骤 | 状态 |
| --- | --- |
| 注册 GitHub 账号 | 待你完成 |
| 公钥添加到账号 | 待你完成 |
| SSH 443 验证 | 待验证 |
| 新建远程仓库 | 待你完成 |
| 首次 push | 待执行 |
| 提交身份改为真实信息 | 待执行 |
