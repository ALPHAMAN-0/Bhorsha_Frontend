# C4 model

The C4 model shows the architecture as a set of maps at different zoom levels: first the whole system, then its parts, then its code. These pages draw the Bhorsha Frontend this way. arc42 links here instead of repeating the diagrams.

| Level | Page | Shows | Audience |
|-------|------|-------|----------|
| 1 | [01-system-context.md](01-system-context.md) | The app as one box, its users and the systems it talks to | Everyone |
| 2 | [02-container.md](02-container.md) | The running parts of the app (browser, service worker and Next.js server) and how they talk | Technical people |
| 3 | [03-component.md](03-component.md) | The main parts inside the browser app and inside the Next.js server | Developers |
| 4 | [04-code.md](04-code.md) | Classes or entities of one component. Not drawn for this app. | Developers |
| + | [05-deployment.md](05-deployment.md) | Where the parts run: online, and in local development | Developers, operators |

## Legend

```mermaid
flowchart LR
    p(["<b>Person</b>"])
    s["<b>Software system</b><br/>this one"]
    c["<b>Container</b>"]
    k["<b>Component</b>"]
    x["<b>External system</b>"]
    d[("<b>Data store</b>")]
    classDef c4person fill:#08427b,stroke:#052e56,color:#ffffff
    classDef c4system fill:#1168bd,stroke:#0b4884,color:#ffffff
    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4component fill:#85bbf0,stroke:#5d82a8,color:#000000
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class p c4person
    class s c4system
    class c,d c4container
    class k c4component
    class x c4external
```

## Notation rules

1. Every element shows its name, its type in brackets, its technology (containers and components) and one line of responsibility.
2. Every arrow points one way and has a label: a verb phrase and the protocol.
3. Every diagram has a heading that gives its level and scope.
4. A diagram has at most about 15 to 20 elements.
5. Names are the same on every page. The names used here are listed in the table below.
6. Only what the code shows is drawn.

## Names used on every page

| Kind | Name | Meaning |
|------|------|---------|
| Person | Visitor | A person who is not logged in |
| Person | Rider | A signed-in user with role `RIDER` |
| Person | Driver | A signed-in user with role `DRIVER` |
| Person | Support Officer | A signed-in user with role `SUPPORT` |
| Person | Admin | A signed-in user with role `ADMIN` |
| Software system | Bhorsha Frontend | This repository, the Next.js web app |
| Container | Browser App | The React pages that run in the browser |
| Container | Service Worker | The script that shows the offline page of the installed app |
| Container | Next.js Server | The Next.js 16 server: page guard, the pages with their first data, login routes, ticket route and API gateway |
| External system | Bhorsha API | The NestJS API in the Bhorsha_Backend repository: REST under `/api/v1`, and Socket.IO |
| External system | Driver App | The web app for drivers, in `driver-app/` of this repository |
| External system | Support App | A second app with the pages of a Support Officer, in `support-app/` of this repository. Drawn only on the deployment page. |
| External system | Google Maps Platform | Maps JavaScript API, Places API (New) and Routes API. Used by the rider pages when a key is set. |
| External system | Public map services | OpenStreetMap and Esri (map tiles), Photon and Nominatim (places), OSRM (roads) |
| External system | bKash | The payment page that a payer is sent to |

Source for the names: `src/app/`, `src/proxy.ts`, `src/features/`, `src/lib/`, `src/components/`, `package.json`, `README.md`.
