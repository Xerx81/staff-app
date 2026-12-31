# Staff App (Daily Quest Tracker)

Staff attendance and daily work reports with a game-style UI. Built with MongoDB, Express, React and Node.

## Features
- Check in, check out and a 6 PM overtime prompt
- Daily work reports, history, XP and achievements
- Forest, desert, spring and space themes
- Admin: manage staff, reset passwords, correct attendance, mark absent, give feedback
- Admin: export CSV and clear old data

## Structure
    client/              React app, Dockerfile, nginx.conf
    server/              Express API, Dockerfile
    docker-compose.yml   mongo, server and client containers

## Quick start (Docker)
Create `.env` next to `docker-compose.yml`:

    JWT_SECRET=output_of_openssl_rand_-hex_32
    ADMIN_PASSWORD=your_strong_password

Then run:

    docker compose up -d --build

Open the port set under `client` in `docker-compose.yml` (for `8080:80`, http://localhost:8080).
Log in as `ADMIN001`. `ADMIN_PASSWORD` applies only when the database is empty.

## Run without Docker
Needs Node.js and MongoDB.

    cd server
    npm install && npm run dev

    cd client                            # second terminal
    npm install && npm run dev

Open http://localhost:5173.

A private IP (such as 192.168.x.x) works only on the office network or VPN.
This setup is HTTP only; add HTTPS before real use.

## Maintenance
| Task | Command |
|---|---|
| Update | `git pull && docker compose up -d --build` |
| Status | `docker compose ps` |
| Logs | `docker compose logs -f server` |
| Back up | `docker compose exec -T mongo mongodump --archive > backup.archive` |

Never run `docker compose down -v`: it deletes the database.
If MongoDB has a password, add your login options to the backup command.
