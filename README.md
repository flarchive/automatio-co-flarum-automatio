# Automatio for Flarum

A research button in the composer, for Flarum 2. The [Automatio](https://automatio.ai) agent can:

- **Research a question**: it searches the web, opens pages and answers with the sources.
- **Write a draft**: a text about your topic with its sources.
- **Check a text**: which statements do public sources confirm or contradict?
- **Read a page**: the text of one public page.

"Insert" puts the answer into the post as Markdown, so you read and change it before you post. The extension is for staff who answer questions, write guides or check claims. It needs an API key of an Automatio account; each use spends credits of that account.

![The research panel](docs/panel.png)

## Install

```bash
composer require automatio/flarum-automatio
```

Tested in a browser with Flarum 2 on PHP 8.3 and 8.4.

## Set up

1. Make an API key at [automatio.ai/integrations](https://automatio.ai/integrations?tab=api-keys). Switch on agent runs for it and give it a credit limit. New accounts start with 1,000 free credits, without a card.
2. Switch on the extension and save the key in its settings. The key stays on the server: the admin page only shows dots. You can set the environment variable `AUTOMATIO_API_KEY` instead, which is used first.
3. Only administrators see the button at first. Give the permission "Research with Automatio in the composer" to the groups that may use it. Each of their questions spends your credits, so do not give it to all members.

## Good to know

- A task takes from ten seconds to several minutes. The browser asks for the result every few seconds.
- A person can read only the tasks they started.
- What you type in the panel is sent to automatio.ai, nothing else from your forum. See the [privacy policy](https://automatio.ai/privacy). Prices are in the [API documentation](https://automatio.ai/api-docs).
- An AI writes the answers. Check the sources before you post.

`js/dist` is put together by `tools/build.sh`; it needs a copy of [automatio-php](https://github.com/automatio-co/automatio-php).

MIT licence. Questions: support@automatio.ai
