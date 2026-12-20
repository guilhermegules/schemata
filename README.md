# Schemata

Schemata is a self-hosted workspace for writing architecture notes and drawing diagrams side by side. Open a Notion page, edit the text in Tiptap, and sketch the system in Excalidraw. Both the notes and the drawing live on the same Notion page.

![Schemata showing the Vigia uptime monitoring notes on the left and an Excalidraw diagram of its workers, storage, and API on the right](docs/images/workspace.png)

## How it works

- **Dashboard** — Open an existing Notion page or create one for a new design.
- **Workspace** — Edit formatted text or Markdown on the left and draw on the right. The canvas starts saving two seconds after you stop editing.
- **Sync Embed** — Add the diagram to the Notion page body or update its existing embed. The embed points to a Schemata URL, so readers can see the drawing without opening the full workspace.

Saving a drawing and embedding it are separate actions. You can keep editing a saved diagram without adding an embed to the page.

## Main flow

```mermaid
flowchart TD
    Login([GitHub OAuth]) -->|Auth.js session| Dashboard
    subgraph App["Schemata · Next.js"]
        Dashboard[Dashboard] -->|Open a Notion page| Workspace[Split workspace]
        Workspace -->|Edit notes| Editor[Tiptap]
        Workspace -->|Draw| Canvas[Excalidraw]
        Workspace -.->|Sync Embed| Sync[Embed API]
    end
    subgraph Page["Notion · one page"]
        Blocks[Page blocks]
        Scene[Excalidraw Data]
        Embed[Embed block]
    end
    Editor -->|PATCH notes| Blocks
    Canvas -->|Autosave after 2 s| Scene
    Sync -.->|Write URL| Embed
    Embed -.->|Load diagram| Viewer["Schemata embed viewer"]
    classDef app fill:#e0e7ff,stroke:#6366f1,color:#1e1b4b
    classDef data fill:#ccfbf1,stroke:#0d9488,color:#134e4a
    classDef optional fill:#fef3c7,stroke:#d97706,color:#78350f
    class Dashboard,Workspace,Editor,Canvas app
    class Scene,Blocks data
    class Sync,Embed,Viewer optional
```

Solid arrows show the editing flow. Dashed arrows show the optional embed. All writes pass through Schemata’s server.

<details>
<summary>Components, requests, and failure modes</summary>

| Component | Runtime | Responsibility |
| --- | --- | --- |
| Sign-in and dashboard | Auth.js and Next.js | Check the session and list pages in the connected Notion database. |
| Workspace | React, Tiptap, Excalidraw | Display the page and send text and drawing changes independently. |
| Route handlers | Next.js and the Notion SDK | Apply edits, save scenes, and create or update embed blocks. |
| Diagram service | Node.js memory | Keep active scenes available within one server process. |
| Notion page | Notion API | Store the notes, serialized scene, and optional viewer URL together. |

**Opening a page.** Without a session, Schemata redirects to sign-in. Without Notion credentials, it opens setup. When you select a page, the server fetches its blocks and scene while checking memory for an active diagram. A failed page load returns a 404.

**Saving changes.** The editor sends `PATCH /api/notion/:pageId`. The canvas sends `PATCH /api/diagrams/:id` after two seconds of inactivity. The server updates memory before writing the scene to Notion. If Notion rejects the write, the in-memory drawing can be newer than the saved copy. A restart discards that temporary state.

**Viewing an embed.** `POST /api/notion/:pageId/sync-embed` writes a link to `/embed/:pageId`. This avoids copying the drawing into the page body, but readers need a reachable Schemata server. If the viewer cannot find a diagram in memory or load it from Notion, it returns a 404.

</details>

## Run locally

Use Node.js 22 (the version in the Dockerfile), npm, a GitHub account, and a Notion workspace where you can create an integration.

### 1. Install dependencies

```sh
git clone https://github.com/guilhermegules/schemata.git
cd schemata
npm ci
cp .env.example .env.local
openssl rand -base64 32
```

Use the generated value for `AUTH_SECRET` in the next step.

### 2. Configure GitHub sign-in

Create a [GitHub OAuth app](https://github.com/settings/applications/new) with these local URLs.

| GitHub setting | Value |
| --- | --- |
| Homepage URL | `http://localhost:3000` |
| Authorization callback URL | `http://localhost:3000/api/auth/callback/github` |

Replace the contents of `.env.local` with the following settings, substituting your own values.

```dotenv
AUTH_SECRET=<generated-secret>
AUTH_GITHUB_ID=<github-client-id>
AUTH_GITHUB_SECRET=<github-client-secret>
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

The example file also includes deployment settings. You can leave those out for local development. The dashboard asks each user to connect Notion after sign-in.

### 3. Prepare the Notion database

1. Create an [internal Notion integration](https://www.notion.so/my-integrations) with **Read content**, **Insert content**, and **Update content** permissions.
2. Create a database or open an existing one. Keep its title column and add a **Text** property named exactly `Excalidraw Data`. Schemata writes the serialized drawing here, so leave it empty.
3. Open the database’s **Connections** menu and add the integration.
4. Copy the integration secret and database ID. In a database URL ending in `/<database-id>?v=<view-id>`, use the ID before `?v=`.

### 4. Open your first workspace

```sh
npm run dev
```

Open [localhost:3000](http://localhost:3000), sign in with GitHub, and enter your Notion credentials when prompted. Open a page, draw a shape, wait for autosave to finish, and reload the workspace. The shape should reappear. You can also check that the page’s `Excalidraw Data` property now contains JSON.

If the dashboard is empty, check that the integration has access to the database and that you entered the database ID. If notes load but drawings fail to save, check the property name, type, and integration permissions.

## Storage and deployment

Schemata runs on Next.js with React and TypeScript. The [Dockerfile](Dockerfile) builds a standalone server. The [Cloud Run script](scripts/deploy-gcp.sh) provisions Google Cloud resources and deploys the service. Review its settings before running it.

| Data | Where it lives |
| --- | --- |
| Notes | Notion page blocks |
| Drawing elements and canvas state | The page’s `Excalidraw Data` property, up to 100 chunks of 2,000 characters each |
| Active diagram records | Server memory, cleared on restart and separate for each instance |
| Uploaded assets | Google Cloud Storage when configured in production with `GCP_PROJECT_ID`, `GCS_BUCKET_NAME`, and application credentials |

Before making the service public, review these behaviors.

- **Sign-in** — The current GitHub sign-in flow accepts any authenticated GitHub user. Setting `ADMIN_EMAIL` alone does not restrict access.
- **Embeds** — The embed route allows anonymous requests. It can use a cached diagram or fall back to the server’s `NOTION_API_KEY` when user credentials are unavailable. Limit the integration’s access to pages you intend to expose.
- **URLs** — Set `NEXT_PUBLIC_APP_URL` to the public HTTPS origin and update the GitHub callback URL to use that origin. Run **Sync Embed** again to replace local links. Readers on other devices cannot reach your localhost.

## Development

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Vitest suite once |
| `npm run typecheck` | Check TypeScript without emitting files |
| `npm run check` | Run Biome checks |
| `npm run build` | Build the production application |
| `npm start` | Start the production server after building |
