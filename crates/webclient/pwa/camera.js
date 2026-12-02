// Desktop camera glue. On a phone the attach row's Camera is a file input
// with `capture`, which opens the camera app. A desktop browser ignores
// `capture` and showed a file dialog instead (Jon), so on a computer the
// app opens a sheet with a live preview and calls in here: start a camera,
// list the others, take a still. The still goes through ndUpload exactly
// like a pasted screenshot, so it lands on the same "Send this?" sheet.
window.ndCamera = (() => {
  let stream = null;

  function video() {
    return document.getElementById("nd-cam-video");
  }

  function stop() {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    const v = video();
    if (v) v.srcObject = null;
  }

  // Starts `deviceId` (or whatever the browser picks for ""), and reports
  // back as JSON: every camera it can now see, the one that's live, or why
  // there's nothing. Labels only exist once permission is granted, which
  // this call is what asks for.
  async function start(deviceId) {
    stop();
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: deviceId
          ? { deviceId: { exact: deviceId } }
          : { width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
    } catch (e) {
      const name = e && e.name;
      const error =
        name === "NotAllowedError"
          ? "Camera access is blocked. Allow it in the browser's site settings, then try again."
          : name === "NotFoundError" || name === "OverconstrainedError"
            ? "No camera found on this computer."
            : name === "NotReadableError"
              ? "The camera is busy in another app."
              : "Couldn't start the camera.";
      return JSON.stringify({ error, cameras: [], current: "" });
    }
    const v = video();
    if (v) {
      v.srcObject = stream;
      try {
        await v.play();
      } catch (_) {}
    }
    let cameras = [];
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      cameras = all
        .filter((d) => d.kind === "videoinput")
        .map((d, i) => ({ id: d.deviceId, label: d.label || "Camera " + (i + 1) }));
    } catch (_) {}
    const track = stream.getVideoTracks()[0];
    const settings = track && track.getSettings ? track.getSettings() : {};
    return JSON.stringify({ error: "", cameras, current: settings.deviceId || "" });
  }

  // A still of the preview, full sensor size, handed to the upload glue.
  // False when there's nothing to take yet.
  function snap() {
    const v = video();
    if (!v || !stream || !v.videoWidth) return false;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d").drawImage(v, 0, 0);
    canvas.toBlob(
      (blob) => {
        stop();
        if (!blob) return;
        const file = new File([blob], "photo-" + Date.now() + ".jpg", { type: "image/jpeg" });
        window.ndUpload.stageFile(file);
      },
      "image/jpeg",
      0.92,
    );
    return true;
  }

  return { start, stop, snap };
})();
