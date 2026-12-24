# Diya

**Find someone you lost in a crowd by asking every help desk at once. No desk shows its list, and there is no central list to leak.**

![A family describes a girl, agrees to one message, and one of four lamps lights](docs/diya.gif)

At big gatherings, lost people are taken to whichever desk is nearest: a clinic, a volunteer post, a station counter. After the 2025 Maha Kumbh, the Uttar Pradesh government said [more than 50,000 separated people had been reunited](https://aninews.in/news/national/general-news/over-50000-separated-individuals-reunited-with-loved-ones-at-prayagraj-mahakumbh20250302165509/) with their families. A family that does not know which desk to try walks between them, often in a language nobody at the desk speaks.

One shared database would be quicker to search. It would also be a searchable list of children who are alone. Diya gives each desk its own website, its own agent and its own register, and lets the family's agent ask them all.

| | |
|---|---|
| **How often it is right** | In made-up crowds, 84.1% of people at a desk are found at that desk, from descriptions with mistakes in them ([how it was measured](#how-often-it-is-right)) |
| **How often it is wrong** | 10.3% of families whose person is at no desk still hear "possible" from one. 18 of 6,000 strangers who made up a child also guessed the held-back answers |
| **When a desk is down** | The others answer as usual, and the page names the one that did not |
| **AI key needed** | Only to talk to the assistant. The tap form, the recorded families, the desks and the self-test work without one |
| **For the jury** | Press **తెలుగు**, then **Ask 4 help desks**, then **Send and ask**. River Clinic's lamp lights. Answer its two questions with *Black thread* and *Bare feet* to get a slip. Then press **मराठी**: no desk has her. Open [North Gate Post](http://localhost:8084/), press **Fill in an example**, and put her in the register. Within 20 seconds the family's page lights up by itself |

## Run it

Node 22 or newer. Nothing to install.

```bash
npm start
```

Open <http://127.0.0.1:8080/>. The four desks run on `localhost:8081` to `8084`, so all five sites are separate origins, as they would be on the web.

## What each side learns

```mermaid
sequenceDiagram
    participant F as Family's page and agent
    participant B as A desk's bridge (desk's own origin)
    participant R as That desk's register
    F->>F: Words in any language become codes from a short list
    Note over F: The family sees the exact message and every desk, and agrees
    F->>B: girl, 6, red frock, two plaits, speaks Telugu
    B->>R: compare
    R-->>F: possible | no | tell me one more thing
    F->>R: In the desk's own window: answers to two held-back questions
    R-->>F: a slip to show in person, with an ID
```

- **A desk never says** who is there, how many people are there, or which detail did not fit. "Tell me one more thing" reads the same whether the description is vague or nearly fits someone.
- **A family never sends** a name, a photo or a phone number. There is no field for them, and anything outside the list is dropped before it is sent.
- **The AI model does not decide.** It turns speech into codes. Plain code compares the codes, using [Fellegi-Sunter record linkage](https://en.wikipedia.org/wiki/Record_linkage#Probabilistic_record_linkage): a rare detail, such as a steel tiffin box, counts for more than a common one. A volunteer makes the final check in person.

![A desk's volunteers note a person they found by tapping what they see](docs/volunteer.png)

## Why it needs the open agentic web

| The need | What it uses |
|---|---|
| Ask many desks that share no owner and no database | Each desk is a site with its own `agent-manifest.json`, network file and origin |
| Any other site can ask a desk too | `search_register` and `get_desk_facts` are shared through the desk's action bridge with every origin, since they give nothing away |
| Only a family that was told "possible" can try the questions | The desk signs each reference. `prove_claim` opens only for the family site, in the desk's own window, so no agent and no calling site sees the answers |
| Nothing is sent by surprise | `ask_desks` is marked irreversible. The page and the assistant show the same sheet: the exact message and every desk |
| A question for one desk, such as how it looks after small children | Diya's agent asks that desk's agent, after the visitor allows it, and that agent asks its own register clerk |
| A family with no AI key, or a model that fails | The page calls the same bridges directly |
| A family that cannot read English | The assistant takes any language the visitor's model knows, the page and the desks' question window are also in Hindi, and the drawing shows what will be sent |

## How often it is right

`npm run bench` runs the shipped desk code on made-up crowds: 10 crowds, 4 desks, 150 people a desk. The descriptions have wrong shades, wrong ages and forgotten things in them. The thresholds were set on seeds 1 to 10, and these numbers come from seeds 1000 to 1009.

| | |
|---|---|
| Found at the right desk, as the right person | 84.1% |
| Told to come in person because the description says too little (not counted above) | 3.5% |
| Extra questions a desk asks first, on average | 0.7 |
| Another desk also says "possible" | 2.5% |
| Person at no desk, but some desk says "possible" | 10.3% |
| A stranger who makes up a believable child hears "possible" | 4.6% |
| ... and then guesses both held-back answers in two tries | 18 of 6,000 (0.3%) |

The page has the same test behind a button, with new people each time.

**These people are made up.** How common each detail is, and how families misremember, are our own estimates. Real numbers need a real desk.

## Checks

```bash
npm test
```

runs 28 tests of the matching, the desk's server, the page's search and the Hindi text.

```bash
npm run e2e
```

needs `npm start` running and [Playwright](https://playwright.dev). It opens the real pages and goes through the family's path, a volunteer adding a person, a desk that is down, a phone, Hindi, and one site's agent asking another's. In the agent part a script stands in for the AI model.

All five sites pass the official [Stage 1 conformance check](https://github.com/cognizant-ai-labs/agentic-web/tree/main/conformance) locally with `--local-site --scripted-only`. The check's one request to a real model has not been made yet.

## Run a desk of your own

1. Copy a file in `desks/`, such as `desks/north-gate.json`. Change the name, the place, the languages and what to bring, and leave `people` empty.
2. Add the desk's address to `desks/sites.local.json`, or to `desks/sites.live.json` for the web.
3. Build. The desk gets its page, its agent, its bridge and its server.

Nothing in the matching is about one event or one country except the word lists in `core/vocab.js`.

### Put it on the web

Each site is one Cloudflare Worker, and each desk's register is that desk's own small database (a Durable Object). Copy `desks/sites.live.example.json` to `desks/sites.live.json`, put your five addresses in it, then:

```bash
npm run build:live
```

```bash
for s in dist/live-deploy/*/; do npx wrangler deploy -c "$s/wrangler.json"; done
```

A real desk sets a PIN for its volunteers with `npx wrangler secret put DESK_PIN`. It then starts with an empty register that only they can open, and records stay until someone closes them. With no PIN, a desk is a public demo: made-up people, and entries that go away after an hour.

## Limits

- The four desks and everyone in them are made up. No real desk uses this yet.
- The assistant has been tested with a script in the model's place, not yet with a real model. How well a given model turns speech into codes is not measured.
- "Possible" is wrong about one time in ten for people who are at no desk. That is why it never says "found", and why two questions and a person with an ID come after it.
- Two questions with six choices each stop a casual stranger, not a determined one. The volunteer is the real check.
- The volunteers' PIN is one shared secret for each desk. A real deployment should give each volunteer a login.
- "Speak" uses the browser's own speech recognition, which some browsers do on their maker's servers.
- The Hindi has not been checked by a second Hindi speaker.

## What is in here

| Folder | |
|---|---|
| `core/` | The word lists, the matching, the register |
| `server/` | One desk's server, for Node and for Cloudflare Workers |
| `src/family/`, `src/desk/` | The two kinds of site |
| `ui/` | The drawing, the tap form, Hindi, fonts |
| `desks/` | One file for each desk |
| `bench/`, `tests/` | The measurements and the checks |
| `vendor/agentify-website/` | The official browser runtime and build scripts, unchanged |

Apache-2.0. The runtime in `vendor/` is by Cognizant AI Lab, also Apache-2.0. The fonts, Baloo 2 and Mukta, are under the SIL Open Font License.
