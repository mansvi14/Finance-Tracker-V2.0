# Finance-Tracker-V2.0

## Deploy on Render

Use branch `main` for both services. Copy the actual HTTPS origins from the
Render dashboard. Service names can differ from their public hostnames.

1. Create a Render Postgres database in the backend region. Use a persistent
   plan for production. A new database starts empty. Startup creates missing
   tables but does not migrate existing data.
2. Create a Static Site with root directory `frontend`, build command
   `npm ci && npm run build`, publish directory `dist` and
   `NODE_VERSION=22.14.0`. Add a **Rewrite** from `/*` to `/index.html`.
   Copy the site's public origin for the next step.
3. Create a **Docker** Web Service with the repository root as its working
   directory. Use `./Dockerfile`, leave the command override empty and set
   the health check path to `/health`. The image includes English Tesseract OCR.
   Set these variables in the backend environment before starting it.

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | Internal Postgres connection URL |
   | `DOCFLOW_JWT_SECRET` | Generate a strong secret once and keep it stable across deploys |
   | `FRONTEND_URL` | Public HTTPS origin of the static site without a path |

4. Set `VITE_API_URL` on the Static Site to the Web Service's public HTTPS
   origin. Rebuild the site after changing this value. Only public values belong
   in Vite variables. The client adds `/api` automatically. Without this
   variable production requests go to the site's own origin.
5. Check `/health` on the API, then sign in on the site and refresh a dashboard
   route. If using a custom domain, update the corresponding origin and redeploy.

Local Vite development defaults to the API on port 8000. No Render variables
are required locally.

This app turns purchase orders into delivery notes and invoices. Extract the ZIP and open PowerShell in the Finance-Tracker folder containing this README, backend, and frontend.

## First-time Windows setup

Install Python 3.12 or newer, Node.js 22.12 or newer with npm, and PostgreSQL 14 or newer. Start the local PostgreSQL service. These commands check that the tools are on your PATH.

~~~powershell
python --version
node --version
npm.cmd --version
psql --version
~~~

Create the database once, using the password you chose when installing PostgreSQL. If the database already exists, continue to the dependency installation.

~~~powershell
psql -h localhost -p 5432 -U postgres -d postgres -W -c "CREATE DATABASE po_dn_system;"
~~~

If PowerShell cannot find psql, you can run the SQL command in pgAdmin's Query Tool while connected to the postgres database. The backend creates the application tables on startup.

Install the project dependencies from the extracted project root.

~~~powershell
python -m venv backend/venv
./backend/venv/Scripts/python.exe -m pip install -r backend/requirements.txt
npm.cmd --prefix frontend ci
~~~

For scanned PDFs and image uploads, install Tesseract with English language data.

~~~powershell
winget install --exact --id tesseract-ocr.tesseract --source winget
~~~

Add the folder containing tesseract.exe to PATH if needed, open a new PowerShell terminal, and run the following command. The language list should include eng. PDF rendering is included with the Python dependencies.

~~~powershell
tesseract --list-langs
~~~

## Run the app

Open two PowerShell terminals in the extracted project root. Keep PostgreSQL running.

**Terminal 1 (backend)**

~~~powershell
$env:PGPASSWORD = [Net.NetworkCredential]::new('', (Read-Host 'Local PostgreSQL password' -AsSecureString)).Password
./backend/venv/Scripts/python.exe -X utf8 -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
~~~

The default PostgreSQL connection uses user postgres, database po_dn_system, and port 5432 on localhost. For another database, set the DATABASE_URL environment variable in the backend terminal.

**Terminal 2 (frontend)**

~~~powershell
npm.cmd --prefix frontend run dev -- --host 127.0.0.1 --port 5173 --strictPort
~~~

Open [Finance Tracker](http://127.0.0.1:5173/login). On the first visit, select **Create one** to register. Open **Upload PO** to submit a PDF or image and review the extracted fields. Signed-in accounts share the same finance workspace.

The [interactive API documentation](http://127.0.0.1:8000/docs) is available while the backend is running. Press Ctrl+C in each terminal to stop the servers. Repeat the two terminal commands for later runs. With the default local configuration, sign in again after restarting the backend.
