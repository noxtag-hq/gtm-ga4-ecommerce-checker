# GA4 Ecommerce Checker (GTM variable template)

A Google Tag Manager variable template that checks every GA4 ecommerce push before it reaches GA4, and tells you what's wrong in plain codes.

Made by [noxtag](https://noxtag.com/), the team that fixes GA4 and GTM tracking. Try the same checks in your browser: [GA4 ecommerce checker](https://noxtag.com/tools/ga4-ecommerce-checker/).

## What it checks

| Code | Problem |
|---|---|
| `ua_format` | The push uses the old Universal Analytics (Enhanced Ecommerce) format. GA4 tags ignore it. |
| `no_ecommerce` | A GA4 ecommerce event with no `ecommerce` object. |
| `no_items` / `items_not_array` | `items` is missing, empty or not an array. |
| `item_no_id` | An item has neither `item_id` nor `item_name`. |
| `price_is_string` / `price_invalid` | A price is text, or can't be read as a number (for example `"$19.99"`). |
| `quantity_invalid` | A quantity isn't a whole number above 0. |
| `value_missing` / `value_invalid` / `value_is_string` | `value` is missing on a purchase, unreadable or text. |
| `currency_missing` / `currency_invalid` | No `currency` next to `value` (GA4 then ignores the value), or not a 3-letter code like `USD`. |
| `value_mismatch` | `value` is more than the allowed % away from the sum of price × quantity. Often shipping or tax is included. |
| `transaction_id_missing` | A purchase or refund without `transaction_id`. |
| `duplicate_transaction` | Optional: this `transaction_id` was already sent from this browser, usually a thank-you page reload. |

Non-ecommerce events return `ok`.

## How to use it

1. In GTM, go to **Templates → Variable Templates → Search Gallery** and add **GA4 Ecommerce Checker**.
2. Create a variable from it, for example `Ecom Check`. Keep the defaults to read the data layer's `ecommerce` key and `event`.
3. Pick what it returns:
   - **Summary** (`ok` or `price_is_string,currency_missing`). Send it as an event parameter, such as `ecom_check`, on your GA4 ecommerce tags. Register it as a custom dimension and you can see broken pushes in GA4.
   - **true / false**. Use it in a trigger condition, for example to stop a purchase tag when the push is broken.
   - **Number of problems** or **list of {code, message}**.
4. Open Preview. With logging on, each problem is written to the browser console with a plain-English message.

Push `{ ecommerce: null }` before each ecommerce push, as Google recommends. Otherwise GTM merges the old and new objects and the checker sees both.

## Permissions

- Reads the data layer keys `ecommerce`, `event` and `gtm.uniqueEventId`.
- Logs to the console in Preview and debug mode only.
- Reads and writes the localStorage key `noxtag_ga4_txids` (the last 50 transaction ids) only when duplicate checking is turned on.

## Development

The template's code is `code.js`. `node test.js` runs it outside GTM, with a small stand-in for the sandbox APIs (`sandbox.js`), against the same cases (`cases.json`) that ship in the template's Tests tab. Found a bug? Open an issue.

## License

Apache 2.0.
