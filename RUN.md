# RoadRescue - kaise chalana hai (Windows PowerShell)
1. Zip extract karo, folder `roadrescue` me jao.
2. `copy .env.example .env` phir `notepad .env` -> MONGODB_URI aur JWT_ACCESS_SECRET bharo, save.
3. `npm install`            (roadrescue folder me)
4. `cd client` , `npm install` , `cd ..`
5. Ek baar: `cd server` , `npm run seed` , `npm run create-admin -- admin@roadrescue.com StrongPass123 "Super Admin" super_admin` , `cd ..`
6. Terminal 1 (roadrescue folder): `npm run dev:server`   -> "RoadRescue API + Socket.IO on :5000"
7. Terminal 2: `cd client` , `npm run dev`   -> http://localhost:5173
