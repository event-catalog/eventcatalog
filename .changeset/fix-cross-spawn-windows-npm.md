---
'@eventcatalog/create-eventcatalog': patch
---

fix(create-eventcatalog): spawn npm through cross-spawn 6.0.10 so catalog setup works on Windows

`cross-spawn` 6.0.8 runs `.cmd` files through `cmd.exe` with a quoted bare name. On Windows that makes `%~dp0` the current directory, so `npm.cmd` looks for `npm-cli.js` inside the new catalog and `npm install` fails. 6.0.10 runs the batch file by its resolved path.
