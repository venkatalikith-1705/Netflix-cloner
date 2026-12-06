# Node.js backend

The supported production server is the Express application in this folder. For setup, Supabase schema, API documentation, tests, and Render deployment, see the project [README](../README.md).

Run locally from the project directory:

```powershell
npm --prefix backend ci
npm --prefix backend test
npm --prefix backend start
```

`app.py` is retained as a legacy Flask/SQLite implementation; it is not started by the Node.js server or the Render configuration.
