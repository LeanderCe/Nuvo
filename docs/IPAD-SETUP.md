# Running the stand on iPads

The laptop is the server. The iPads only open the app in Safari. Printing, the AI and Junction all run on the laptop.

## Setup (10 minutes)

1. Laptop and all iPads join the **same Wi-Fi**. Expo or uni Wi-Fi often blocks devices from seeing each other. Safest: bring a small travel router, or use an iPhone hotspot for all devices. Test this before Friday.
2. On the laptop run `npm start`. The terminal prints the addresses for the iPads, for example:
   `iPads on the same Wi-Fi: one device http://192.168.1.23:8787 | stations http://192.168.1.23:8787/?station=1 ...`
3. The first time, macOS asks whether "node" may accept incoming connections: click **Allow**.
4. On each iPad open Safari and type the address:
   - Three iPads: `?station=1` (check-in + Fitness), `?station=2` (Nutrition), `?station=3` (Wellbeing, then the plan, chat and "Before you go"). The visitor carries a 3-digit pass number from one iPad to the next.
   - One iPad does everything: the address without `?station`.
5. In Safari tap Share, then **Add to Home Screen**. Open Nuvo from the home screen: it runs full screen without the address bar.
6. Lock each iPad to the app: Settings, Accessibility, **Guided Access** on, set a code. Open Nuvo, triple-click the top button, Start. Visitors can then not leave the app.
7. Settings, Display & Brightness, **Auto-Lock: Never**, and keep the iPads charging.

## Good to know

- Each screen resets after 3 minutes without a tap.
- If an iPad reloads, the visitor keeps their place.
- The staff page `http://<laptop-ip>:8787/staff` works from any iPad or phone (PIN from `.env`).
- If the laptop's IP changes (new Wi-Fi), the iPad addresses change too. Re-add the home screen icon.
- Junction login windows open as a new Safari tab and close themselves after login. Not yet tested on a real iPad: try it once before Friday.
