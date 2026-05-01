# tail-cli

<img src="demo.png">

Tailscale 상태 확인과 SSH 접속을 빠르게 하기 위한 터미널 CLI입니다. `/connect` 명령어로 Tailscale 기기 목록을 화살표 메뉴에서 선택하고, 저장된 SSH 사용자명으로 바로 접속할 수 있습니다.

## 요구사항

**Linux/macOS용으로 만듬.**

- Linux 또는 macOS
- Node.js
- npm
- Tailscale CLI
- SSH client

Node.js/npm이 없는 Ubuntu/Debian 환경에서는 먼저 설치합니다.

```bash
sudo apt update
sudo apt install -y nodejs npm git openssh-client
```

apt의 Node.js 버전이 너무 오래된 경우 NodeSource를 사용할 수 있습니다.

```bash
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt install -y nodejs git openssh-client
```

Tailscale이 없다면 공식 설치 스크립트로 설치할 수 있습니다.

```bash
curl -fsSL https://tailscale.com/install.sh | sh
```

macOS에서는 Tailscale 앱 또는 CLI가 설치되어 있어야 합니다.

## 다른 컴퓨터에서 설치

GitHub에서 받아서 설치합니다.

```bash
git clone https://github.com/choimagon/TailscaleSSH_CLI.git
cd TailscaleSSH_CLI
node bin/tail-cli.js setup
```

`setup`은 `~/.local/bin/tail-cli` 실행 파일을 만듭니다. `tail-cli` 명령이 바로 잡히지 않으면 아래 줄을 `~/.bashrc` 또는 `~/.zshrc`에 추가한 뒤 터미널을 다시 열어주세요.

```bash
export PATH="$HOME/.local/bin:$PATH"
```

설치하지 않고 바로 실행할 수도 있습니다.

```bash
node bin/tail-cli.js
```

## 실행

CLI를 시작합니다.

```bash
tail-cli
```

CLI 안에서 사용할 수 있는 명령:

```text
/status
/connect
/update
/setup
/help
/exit
```

메인 프롬프트에서는 Tab으로 명령어를 자동완성할 수 있습니다.

## 화면

초기 화면에서는 Tailscale 버전과 온라인 기기 수만 간단히 보여줍니다.

```text
Tailscale
---------------------------------------------------
  version : 1.96.4    | online : 4/5
---------------------------------------------------

tail-cli >
```

## SSH 연결

`/connect`를 실행하면 `tailscale status --json`에서 가져온 기기 목록을 표시합니다.

```text
[✓]  ●   desktop
[ ]  ●   laptop
[ ]  ✕   server
```

- 화살표 키: 이동
- Enter: 선택한 기기로 SSH 연결
- q: 선택한 기기의 SSH 사용자명 등록 또는 변경
- Esc: 연결 화면을 나가고 초기 화면으로 돌아가기

처음 연결하는 기기는 SSH 사용자명을 입력해야 합니다. 입력한 값은 다음 위치에 저장됩니다.

```text
~/.config/tail-cli/hosts.json
```

이후 같은 기기에 연결할 때는 저장된 사용자명을 사용해서 자동으로 `ssh 사용자명@Tailscale주소`를 실행합니다.

## 업데이트

Tailscale 클라이언트를 업데이트하려면 CLI 안에서 실행합니다.

```text
/update
```

또는 바로 실행할 수도 있습니다.

```bash
tail-cli update
```

Linux/macOS에서 `tailscale update --yes`를 실행합니다. 관리자 권한이 필요하면 자동으로 `sudo tailscale update --yes`를 다시 시도합니다.

## 개발

문법 체크:

```bash
npm run check
```

직접 실행:

```bash
node bin/tail-cli.js
node bin/tail-cli.js connect
node bin/tail-cli.js update
```
