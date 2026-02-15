## GitHub Authentication
- GitHub連携が必要な操作では、プロジェクト直下の`.env`に保存された認証情報を使うこと。
- 使用する環境変数:
  - `GITHUB_TOKEN`
  - `GITHUB_USERNAME`
- 実行前に `source .env`（または同等の方法）で読み込んでからGitHub API/Git操作を行うこと。
- 認証情報をログやコミットに出力しないこと。

## Source Code Management
- このプロジェクトのソースコードはGitHubで管理すること。
- 変更は`git`で履歴管理し、意味のある単位でコミットすること。
- 作業完了後は`origin/main`へプッシュして、GitHub上の状態を最新に保つこと。

## Work Log
- 以後の作業ログはこの`AGENTS.md`に追記すること。

### 2026-02-14
- Added work-log policy to `AGENTS.md`.
- Corrected destination from `AGENT.md` to `AGENTS.md`.
- Implemented CLI dating game loop in `main.swift` using `game_data.json` and `DatingGameModels.swift`.
- Added scoring, discovery unlock, block conditions (sexual/harassment/privacy pressure), and turn-based invite win condition.
- Added browser-playable version (`index.html`, `style.css`, `app.js`) with turn-based chat flow and UI.
- Implemented block conditions in web version for sexual/harassment/privacy-pressure messages and reply-delay timeout.
- Added browser scoring, hidden info reveal mechanics, and turn-count based date success result display.
- Removed `202602/hadegame` (Neon Burst Arena) and stopped its server process.
- Rebound browser play endpoint to this project on `http://127.0.0.1:8000/index.html`.
- Hid the visible "new information" section and stopped exposing discovered hidden info in chat logs.
- Updated chat UI to show sent/received message history in left/right chat-bubble format.
- Improved NPC reply logic to align responses with configured profile topics and provide concrete content for matching questions.
- Added specific book-topic responses with title/content-style answers for questions like recent reading.
- Added out-of-scope question fallback replies to avoid deep dives into non-profile topics.
- Hid visible affinity from players by removing score values from status and system logs while keeping internal scoring.
