import api from "./api";

const GOOGLE_SCRIPT_ID = "slotify-google-meet-sdk";

const loadGoogleIdentitySdk = () => {
  if (window.google?.accounts?.id || window.google?.accounts?.oauth2) {
    return Promise.resolve(true);
  }

  const existingScript = document.getElementById(GOOGLE_SCRIPT_ID);
  if (existingScript) {
    return new Promise((resolve) => {
      const checkReady = () => {
        if (window.google?.accounts?.id || window.google?.accounts?.oauth2) {
          resolve(true);
          return;
        }

        window.setTimeout(checkReady, 100);
      };

      checkReady();
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.id = GOOGLE_SCRIPT_ID;
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error("Could not load Google sign-in. Check your network and retry."));
    document.body.appendChild(script);
  });
};

const connectGoogleForMeet = async () => {
  const googleClientId = process.env.REACT_APP_GOOGLE_CLIENT_ID;

  if (!googleClientId) {
    throw new Error("Google Meet setup is not configured in the frontend environment.");
  }

  await loadGoogleIdentitySdk();

  return new Promise((resolve, reject) => {
    const codeClient = window.google.accounts.oauth2.initCodeClient({
      client_id: googleClientId,
      scope: "https://www.googleapis.com/auth/calendar.events",
      ux_mode: "popup",
      callback: async (response) => {
        if (!response.code) {
          reject(new Error("Google sign-in did not return an authorization code."));
          return;
        }

        try {
          await api.post("/api/calendar/google/exchange", {
            code: response.code,
            redirectUri: "postmessage",
          });
          resolve(true);
        } catch (requestError) {
          reject(new Error(requestError.response?.data?.message || "Unable to connect Google for Meet creation."));
        }
      },
    });

    codeClient.requestCode();
  });
};

export { connectGoogleForMeet, loadGoogleIdentitySdk };