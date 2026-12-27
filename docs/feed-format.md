# Feed format

The companion writes this JSON to the bar, and a hub serves it at `GET /usage`.

```json
{
  "generated_at": "2026-11-13T14:23:09Z",
  "accounts": [
    {
      "provider": "claude",
      "account": "gmail",
      "blocked": false,
      "observed_at": "2026-11-13T14:04:39Z",
      "windows": [{ "name": "5h", "minutes": 300, "used_percent": 16, "resets_at": 1794591000 }],
      "error": "sign in"
    }
  ]
}
```

`account` is a short, non-identifying label: the first part of the login's email domain
(`gmail`, `yld`). `resets_at` is in Unix seconds. `error` is optional and replaces the windows
on the bar. A window with no limit to measure against, such as a prepaid balance, has
`"used_percent": null` and a short `value` (`"$12.40"`) that the bar shows instead of a bar.
