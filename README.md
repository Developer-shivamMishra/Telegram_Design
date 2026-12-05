# Telegram_Design

A learning-focused Telegram clone built to practice **WebSockets (Socket.IO)**, **Redis** and real-world chat system design.

Based on the [Telegram System Design](https://github.com/Eng-Elias/Distributed-Systems-Design-Handbook/blob/main/Real_World_Solutions_Examples/Chat_App_Telegram/Telegram_System_Design.md) from the Distributed Systems Design Handbook.

## Stack

| Layer | Tech |
|---|---|
| Client | React (Vite) + Tailwind CSS + socket.io-client + Zustand |
| Server | Node.js + Express + Socket.IO |
| Database | MongoDB (Mongoose) |
| Cache / Pub-Sub | Redis |
| Infra | Docker Compose |

## Repository structure

```
Telegram_Design/
├─ client/   # React + Tailwind frontend
├─ server/   # Express + Socket.IO backend
└─ docker-compose.yml
```

## Branching workflow

| Branch | Purpose |
|---|---|
| `main` | stable, merged code |
| `server` | all backend work (`server/` folder) |
| `client` | all frontend work (`client/` folder) |

Work happens on `server` / `client`, then gets merged into `main` via Pull Request after each phase.

## Features (planned)

- Phone + OTP login
- 1-on-1 chats, groups, channels
- Typing indicator, online / last seen
- Sent / delivered / read receipts
- Image & file sharing
- Horizontal scaling with the Socket.IO Redis adapter
