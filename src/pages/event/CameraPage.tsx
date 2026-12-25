import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { EventSpace } from "../../types";
import { useEventBySlug } from "../../stores/eventStore";
import { useUploadStore } from "../../stores/uploadStore";
import { createVideoPoster, readMediaFile } from "../../lib/media";
import { NotFoundPage } from "../NotFound";
import { JoinGate } from "./JoinGate";
import { useAuthStore } from "../../stores/authStore";
import { useFirestoreStore } from "../../stores/firestoreStore";
import { useGuestAuth } from "../../hooks/useGuestAuth";
import { IconButton } from "../../components/ui/Button";
import { Spinner } from "../../components/ui/Progress";
import { UploadsSheet } from "../../components/upload/UploadsSheet";
import { cn, formatDuration } from "../../lib/utils";
import {
  IconCamera,
  IconClose,
  IconFlash,
  IconFlip,
  IconUpload,
} from "../../components/icons";
import { toast } from "../../stores/toastStore";

type CamState = "starting" | "ready" | "denied";
type Mode = "photo" | "video";

const VIDEO_TYPES = [
  "video/mp4;codecs=avc1",
  "video/mp4",
  "video/webm;codecs=vp9,opus",
  "video/webm",
];

export function CameraPage() {
  const { slug } = useParams();
  const guestAuth = useGuestAuth();
  const guestReady = guestAuth.status === "ready";
  const event = useEventBySlug(slug, guestReady);
  const lookupStatus = useFirestoreStore((s) => (slug ? s.eventLookups[slug] : undefined));
  const uid = useAuthStore((s) => s.user?.uid);
  const membership = useFirestoreStore((s) => (event ? s.memberships[event.id] : undefined));
  const [demoJoinedNow, setDemoJoinedNow] = useState(false);

  useEffect(() => {
    if (guestReady && event && !event.demo && uid) {
      useFirestoreStore.getState().watchMembership(event.id, uid);
    }
  }, [guestReady, event?.id, event?.demo, uid]);

  if (guestAuth.status === "error") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center text-[13px] text-ink-400">
        Could not initialize guest access. Check your connection and try again.
        <button type="button" onClick={guestAuth.retry} className="underline underline-offset-4">
          Retry
        </button>
      </div>
    );
  }
  if (!guestReady) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-[13px] text-ink-500">
        Loading…
      </div>
    );
  }
  if (!event) {
    if (lookupStatus === "missing") return <NotFoundPage />;
    if (lookupStatus === "error") {
      return (
        <div className="flex min-h-dvh items-center justify-center px-6 text-center text-[13px] text-ink-400">
          Could not load this event space. Check your connection and refresh the page.
        </div>
      );
    }
    return (
      <div className="flex min-h-dvh items-center justify-center text-[13px] text-ink-500">
        Loading event…
      </div>
    );
  }

  const isOrganizer = Boolean(event.organizerUid && uid && event.organizerUid === uid);
  const demoJoined =
    demoJoinedNow || sessionStorage.getItem(`memoir-joined-${event.slug}`) === "1";
  if ((event.joinCode || event.joinCodeHash) && !isOrganizer && !membership && !demoJoined) {
    return <JoinGate event={event} onJoined={() => setDemoJoinedNow(true)} />;
  }

  return <CameraContent event={event} />;
}

function CameraContent({ event }: { event: EventSpace }) {
  const navigate = useNavigate();
  const enqueue = useUploadStore((s) => s.enqueue);
  const online = useUploadStore((s) => s.online);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordStartRef = useRef(0);
  const hasAudioRef = useRef(true);

  const [facing, setFacing] = useState<"user" | "environment">("environment");
  const [camState, setCamState] = useState<CamState>("starting");
  const [mode, setMode] = useState<Mode>("photo");
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [flash, setFlash] = useState(false);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startStream = useCallback(async () => {
    setCamState("starting");
    stopStream();
    const videoConstraints: MediaTrackConstraints = {
      facingMode: { ideal: facing },
      width: { ideal: 1920 },
      height: { ideal: 1080 },
    };
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: true,
        });
        hasAudioRef.current = true;
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints });
        hasAudioRef.current = false;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play().catch(() => undefined);
      }
      const track = stream.getVideoTracks()[0] as
        | (MediaStreamTrack & { getCapabilities?: () => MediaTrackCapabilities })
        | undefined;
      const caps = track?.getCapabilities?.() as (MediaTrackCapabilities & { torch?: boolean }) | undefined;
      setTorchSupported(!!caps?.torch);
      setTorchOn(false);
      setCamState("ready");
    } catch {
      setCamState("denied");
    }
  }, [facing, stopStream]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setCamState("starting");
      stopStream();
      const videoConstraints: MediaTrackConstraints = {
        facingMode: { ideal: facing },
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      };
      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: videoConstraints,
            audio: true,
          });
          hasAudioRef.current = true;
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints });
          hasAudioRef.current = false;
        }
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => undefined);
        }
        const track = stream.getVideoTracks()[0] as
          | (MediaStreamTrack & { getCapabilities?: () => MediaTrackCapabilities })
          | undefined;
        const caps = track?.getCapabilities?.() as
          | (MediaTrackCapabilities & { torch?: boolean })
          | undefined;
        setTorchSupported(!!caps?.torch);
        setTorchOn(false);
        setCamState("ready");
      } catch {
        if (!cancelled) setCamState("denied");
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facing]);

  // Stop the stream and any recording when leaving the page.
  useEffect(() => {
    return () => {
      stopStream();
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    };
  }, [stopStream]);

  // Recording timer
  useEffect(() => {
    if (!recording) return;
    const t = window.setInterval(() => setRecSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [recording]);

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (facing === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        enqueue(event.id, {
          blob,
          kind: "photo",
          width: canvas.width,
          height: canvas.height,
          name: `IMG_${Date.now()}.jpg`,
        });
        navigator.vibrate?.(12);
      },
      "image/jpeg",
      0.92
    );
    setFlash(true);
    window.setTimeout(() => setFlash(false), 140);
  };

  const toggleRecording = () => {
    if (recording) {
      recorderRef.current?.stop();
      return;
    }
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === "undefined") return;
    const mimeType = VIDEO_TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    try {
      const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        const blob = new Blob(chunksRef.current, {
          type: rec.mimeType || "video/mp4",
        });
        const video = videoRef.current;
        const duration = Math.max(1, Math.round((Date.now() - recordStartRef.current) / 1000));
        recorderRef.current = null;
        setRecording(false);
        setRecSeconds(0);
        navigator.vibrate?.([10, 40, 10]);
        if (blob.size > 0) {
          // Poster frame so the clip has a real thumbnail in strips and grids.
          const poster = await createVideoPoster(blob);
          enqueue(event.id, {
            blob,
            kind: "video",
            width: video?.videoWidth || 1280,
            height: video?.videoHeight || 720,
            duration,
            poster,
            name: `VID_${Date.now()}`,
          });
        }
      };
      recordStartRef.current = Date.now();
      rec.start(250);
      recorderRef.current = rec;
      setRecording(true);
      setRecSeconds(0);
    } catch {
      setRecording(false);
    }
  };

  const switchMode = (m: Mode) => {
    if (m === mode) return;
    if (recording) recorderRef.current?.stop();
    setMode(m);
  };

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !torchSupported) return;
    try {
      await track.applyConstraints({
        advanced: [{ torch: !torchOn }] as unknown as MediaTrackConstraintSet[],
      });
      setTorchOn((v) => !v);
    } catch {
      setTorchSupported(false);
    }
  };

  const flipCamera = () => setFacing((f) => (f === "user" ? "environment" : "user"));

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    if (!event.settings.allowUploads) {
      toast("The organizer has paused guest uploads.", "error");
      return;
    }

    let added = 0;
    for (const file of Array.from(files).slice(0, 20)) {
      try {
        enqueue(event.id, await readMediaFile(file));
        added++;
      } catch (err) {
        console.error(`Could not read selected media "${file.name}":`, err);
        toast(`Could not open ${file.name}. Choose another photo or video.`, "error");
      }
    }
    if (added > 0) {
      toast(`${added} ${added === 1 ? "memory" : "memories"} added to the upload queue`);
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink-950">
      {/* Camera area */}
      <div className="relative min-h-0 flex-1">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={cn(
            "h-full w-full object-cover transition-opacity duration-500",
            camState === "ready" ? "opacity-100" : "opacity-0",
            facing === "user" && !recording && "scale-x-[-1]"
          )}
        />

        {/* Shutter flash */}
        <AnimatePresence>
          {flash && (
            <motion.div
              initial={{ opacity: 0.8 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0 bg-cream-50"
            />
          )}
        </AnimatePresence>

        {/* Top bar */}
        <div className="absolute inset-x-0 top-0 z-20 flex items-center px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="flex items-center gap-1.5">
            <IconButton
              label="Close camera"
              onClick={() => navigate(`/e/${event.slug}/gallery`)}
              solid
            >
              <IconClose />
            </IconButton>
            {torchSupported && (
              <IconButton
                label={torchOn ? "Turn torch off" : "Turn torch on"}
                onClick={toggleTorch}
                solid
                className={cn(torchOn && "bg-cream-50 text-ink-950 hover:bg-cream-100")}
              >
                <IconFlash />
              </IconButton>
            )}
          </div>
          <span className="absolute left-1/2 max-w-[calc(50vw-3rem)] -translate-x-1/2 truncate text-center font-display text-sm font-medium tracking-tight">
            {event.name}
          </span>
        </div>

        {/* Recording indicator */}
        <AnimatePresence>
          {recording && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="absolute top-[max(4rem,calc(env(safe-area-inset-top)+3.5rem))] left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink-950/70 px-3.5 py-1.5 backdrop-blur-md"
            >
              <span className="h-2 w-2 animate-pulse-soft rounded-full bg-cream-50" />
              <span className="text-xs font-medium tabular-nums text-cream-50">
                {formatDuration(recSeconds)}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* States */}
        {camState === "starting" && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3">
            <Spinner className="h-6 w-6 text-ink-300" />
            <p className="text-sm text-ink-400">Starting camera…</p>
          </div>
        )}
        {camState === "denied" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center px-6">
            <div className="max-w-sm rounded-2xl border border-ink-700 bg-ink-900/90 p-7 text-center backdrop-blur-xl">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-ink-700 bg-ink-950 text-ink-300">
                <IconCamera />
              </span>
              <h2 className="mt-4 font-display text-xl font-medium tracking-tight">
                Camera access is off
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-400">
                Allow camera permission in your browser settings, then try again.
                You can choose photos from your device below.
              </p>
              <div className="mt-5 flex justify-center gap-2.5">
                <button
                  type="button"
                  onClick={startStream}
                  className="h-10 rounded-full bg-cream-50 px-5 text-sm font-medium text-ink-950 transition-transform active:scale-95"
                >
                  Try again
                </button>
                <Link
                  to={`/e/${event.slug}/gallery`}
                  className="inline-flex h-10 items-center rounded-full border border-ink-600 px-5 text-sm text-cream-50 transition-colors hover:bg-ink-800"
                >
                  Back to event
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Bottom controls */}
        <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-ink-950/90 via-ink-950/40 to-transparent px-6 pt-14 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-md">
            {!online && (
              <p className="mb-4 rounded-xl border border-cream-50/15 bg-ink-950/70 px-4 py-2.5 text-center text-[12px] leading-relaxed text-cream-50/85 backdrop-blur-md">
                You're offline. Captures are saved on this device and will upload when you're back online.
              </p>
            )}
            <div className="flex items-center justify-between">
              {/* Choose from device */}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={!event.settings.allowUploads}
                className="relative flex h-11 w-11 items-center justify-center rounded-full border border-cream-50/15 bg-ink-950/50 text-cream-50 backdrop-blur-md transition-colors hover:bg-ink-950/70"
                aria-label="Choose photos or videos from your device"
                title="Choose photos or videos"
              >
                <IconUpload className="h-[18px] w-[18px]" />
              </button>

              {/* Shutter */}
              <div className="flex flex-col items-center gap-3.5">
                <div className="flex items-center rounded-full border border-cream-50/15 bg-ink-950/50 p-0.5 backdrop-blur-md">
                  {(["photo", "video"] as Mode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => switchMode(m)}
                      className={cn(
                        "rounded-full px-3.5 py-1 text-[12px] font-medium capitalize transition-colors",
                        mode === m ? "bg-cream-50 text-ink-950" : "text-ink-300"
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={mode === "photo" ? capturePhoto : toggleRecording}
                  disabled={camState !== "ready" || !event.settings.allowUploads}
                  aria-label={
                    mode === "photo"
                      ? "Take photo"
                      : recording
                        ? "Stop recording"
                        : "Start recording"
                  }
                  className="flex h-[74px] w-[74px] items-center justify-center rounded-full border-[3px] border-cream-50/90 disabled:opacity-40"
                >
                  <motion.span
                    animate={{
                      width: recording ? 26 : 56,
                      height: recording ? 26 : 56,
                      borderRadius: recording ? 8 : 999,
                    }}
                    transition={{ type: "spring", stiffness: 320, damping: 26 }}
                    className="block bg-cream-50"
                  />
                </motion.button>
              </div>

              {/* Flip */}
              <IconButton
                label="Switch camera"
                onClick={flipCamera}
                solid
                className="h-11 w-11"
              >
                <IconFlip className="h-[18px] w-[18px]" />
              </IconButton>
            </div>
          </div>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,video/*"
          multiple
          className="hidden"
          onChange={(e) => void onFiles(e.target.files)}
        />
      </div>

      <UploadsSheet eventId={event.id} />
    </div>
  );
}