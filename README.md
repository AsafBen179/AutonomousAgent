# Universal Autonomous Agent Core (UAAC)

A secure, self-improving, and autonomous AI operating layer for Windows 11.

## Architecture

The UAAC follows a "Trinity" architecture:

```
                    +-----------------------+
                    |    WhatsApp Bridge    |
                    |  (Communication Hub)  |
                    +-----------+-----------+
                                |
                    +-----------v-----------+
                    |   EXECUTION GUARD     |
                    |   (Safety Gateway)    |
                    |                       |
                    | GREEN  -> Auto-exec   |
                    | YELLOW -> Log+Exec    |
                    | RED    -> Approval    |
                    +-----------+-----------+
                                |
          +---------------------+---------------------+
          |                     |                     |
+---------v---------+ +---------v---------+ +---------v---------+
|  Memory Engine    | |  OS Automation    | |  Browser Control  |
|  (Self-Learning)  | |  (PyAutoGUI/PS)   | |  (Playwright)     |
+-------------------+ +-------------------+ +-------------------+
```

## Safety Classification System

| Level  | Description | Action |
|--------|-------------|--------|
| GREEN  | Read operations, safe file edits | Auto-execute |
| YELLOW | Deletions, package installs, OS changes | Execute + Log to WhatsApp |
| RED    | Registry edits, system deletions, credentials | Pause + Request WhatsApp Approval |
| BLACK  | Destructive commands | Hard-blocked, never executed |

## Project Structure

```
AutonomousAgent/
├── config/
│   └── guard_policy.json      # Command classification rules
├── src/
│   ├── guard/                 # Execution Guard (MCP Server)
│   │   ├── index.ts           # MCP Server entry point
│   │   ├── classifier.ts      # Command risk classifier
│   │   └── interceptor.ts     # Command interceptor
│   ├── memory/                # Self-correction engine
│   │   ├── schema.ts          # Database schema
│   │   └── knowledge-base.ts  # Learning system
│   ├── automation/            # OS & Browser control
│   │   ├── browser.ts         # Playwright integration
│   │   └── system.ts          # OS automation
│   └── bridge/                # WhatsApp integration
│       └── whatsapp-client.ts # Bridge communication
├── package.json
├── tsconfig.json
└── README.md
```

## Installation

```bash
npm install
npm run build
```

## Usage

### Start the Execution Guard (MCP Server)

```bash
npm run guard
```

### Configure Claude Code to use the Guard

Add to your MCP settings:
```json
{
  "mcpServers": {
    "execution-guard": {
      "command": "node",
      "args": ["C:/AutonomousAgent/dist/guard/index.js"]
    }
  }
}
```

## WhatsApp Integration

The agent connects to the existing WhatsApp Bridge at:
- **WhatsApp API**: `http://localhost:3000`
- **Claude Bridge**: `http://localhost:3001`

## Safety Constraints

1. The agent **cannot** disable its own Guard or Memory modules
2. Every action is committed to Git with clear reasoning
3. All commands pass through the Execution Guard before running
4. Critical operations require explicit WhatsApp approval

## Development

```bash
# Run in development mode
npm run dev

# Run tests
npm test

# Build for production
npm run build
```

## License

Private - Internal Use Only
