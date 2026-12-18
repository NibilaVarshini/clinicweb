# PhysioCare Clinic: web app

The web version of the PhysioCare mobile app (`../physioclinic`). It has the same features and roles (admin, doctor, receptionist, nurse and patient) and uses the same API (`../server`, `/api/v1`).

Built with React 19, Vite, Tailwind CSS v4, react-router v7, axios, react-hook-form + yup, and lucide-react.

## Run it

```bash
# 1. API (in ../server)
npm run migrate        # applies new SQL migrations, including 010_billing_and_admin.sql
npm run dev            # http://localhost:5000

# 2. Web app (here)
npm install
npm run dev            # http://localhost:5173
```

During development the browser calls `/api/v1/...` on the Vite server, which forwards it to `API_PROXY_TARGET` (default `http://localhost:5000`). Because of this, CORS does not need to be set up. See `.env.example`.

**Production build:** set `VITE_API_BASE_URL` to the deployed API (for example `https://clinicserver-pi.vercel.app/api/v1`) and run `npm run build`. Then add the site's origin to the API's `CORS_ORIGINS`. In production the server only accepts browser requests from the origins listed there.

## Folder structure

```
src/
├── main.jsx, App.jsx        Providers (auth, toast, confirm dialog) + router
├── index.css                Tailwind + theme tokens (same colours as the mobile theme)
├── config/config.js         API_BASE_URL, CLINIC details
├── constants/               roles, permissions (ROLE_PERMISSIONS, canEditSchedule), appointment statuses
├── services/                API layer, one file per domain (same functions as the mobile services)
├── context/                 AuthContext (session, token refresh, can()), ToastContext, DialogContext
├── hooks/                   useAuth, useAsync, useDetail, useToast, useConfirm, useLookups
├── utils/                   date, schedule, validation (yup schemas), patientAssessment, format, storage (localStorage)
├── routes/                  paths.js (all URLs), router.jsx, guards.jsx (RequireAuth, GuestOnly, Allow), navConfig.js (sidebar per role)
├── layouts/                 AppLayout (sidebar + top bar), AuthLayout
├── components/
│   ├── ui/                  Button, TextField, Select, DateInput, Card, Modal, DataTable, Tabs, StatusBadge, …
│   ├── charts/              BarChart, LineChart, DonutChart (SVG)
│   ├── dashboard/  patients/  doctors/  appointments/  clinical/  billing/
└── pages/
    ├── auth/  dashboard/  patients/  doctors/  appointments/  clinical/
    ├── reception/  admin/  profile/
    └── NotFound.jsx, Forbidden.jsx
```

## Mobile → web map

| Mobile (`physioclinic/src`) | Web (`reactui/src`) |
|---|---|
| `navigation/routes.js` (`ROUTES`) | `routes/paths.js` |
| `navigation/roleNavigators.js` tabs + `MoreScreen` | `routes/navConfig.js`: one sidebar per role |
| `navigation/createTabStack.jsx` stack screens | nested URLs in `routes/router.jsx` |
| `screens/<area>/XScreen.jsx` | `pages/<area>/XPage.jsx` |
| `components/PrimaryButton`, `CustomTextInput`, `CustomDropdown`, `DatePicker` | `components/ui/Button`, `TextField`, `Select`, `DateInput` |
| `components/RecordTable`, `FlatList` lists | `components/ui/DataTable` |
| `components/ConfirmationDialog`, `ToastMessage` | `components/ui/ConfirmDialog`, `Toast` |
| `utils/storage.js` (AsyncStorage) | `utils/storage.js` (localStorage, same API) |
| `apiClient.postFile({ uri, type })` | `apiClient.postFile(File)` |
| `Share.share` / native print module | `services/printService.js`: `printHtml()`, `copyText()` |

### URLs

| URL | Who |
|---|---|
| `/login`, `/register`, `/forgot-password`, `/verify-otp`, `/reset-password` | everyone (signed out) |
| `/` dashboard | admin, doctor, receptionist, patient (nurses go to `/appointments`) |
| `/appointments`, `/appointments/new`, `/appointments/:id`, `/appointments/:id/consultation` | by role and permission |
| `/patients`, `/patients/new`, `/patients/:id`, `/patients/:id/edit` | staff |
| `/doctors`, `/doctors/new`, `/doctors/:id`, `/doctors/:id/edit`, `/doctors/:id/schedule` | admin; doctors edit their own schedule |
| `/prescriptions`, `/prescriptions/:id`, `/consultations/:consultationId/prescription` | admin, doctor, patient |
| `/payments`, `/payments/collect`, `/payments/:id/bill` | receptionist (and admin) |
| `/admin/*`: payments, dues, refunds, cash close, reports, patient overview, printouts, bills, assets, expenses, employees, nurses | admin |
| `/profile`, `/profile/edit` | everyone (signed in) |

## Conventions

- Pages load data with `useAsync(loader, deps)` (or `useDetail(loader)` for `/:id` pages) and call the services. They don't call axios themselves.
- Access checks use `useAuth().can(PERMISSIONS.X)` like the mobile app. The router also guards each URL with `<Allow roles permission>`. The server enforces the same rules.
- Forms use react-hook-form with `register()` and the yup schemas in `utils/validation.js`. These are the same schemas as the mobile app.
- Colours come from Tailwind tokens (`bg-primary`, `text-ink-muted`, `bg-danger-light`, …) defined in `index.css`.
