declare global {
  interface Window {
    gapi: any;
    google: any;
  }
}

export async function loadGooglePicker(apiKey: string, clientId: string) {
  return new Promise<void>((resolve) => {
    if (window.google?.picker) {
      resolve();
      return;
    }

    const gapiScript = document.createElement("script");
    gapiScript.src = "https://apis.google.com/js/api.js";
    gapiScript.onload = () => {
      window.gapi.load("client:picker", () => {
        window.gapi.client.setApiKey(apiKey);
        resolve();
      });
    };

    document.body.appendChild(gapiScript);
  });
}
