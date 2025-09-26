
"use client";

import { useState, useRef, useEffect, useCallback, type FC } from "react";
import { Mic, Square, Play, RotateCw } from "lucide-react";
import { getSongFromHumming } from "@/app/actions";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { HummingToSongMatchOutput } from "@/ai/flows/humming-to-song-match";

type Status = "idle" | "recording" | "loading" | "success" | "error";

const MusicIcon3D: FC<{ className?: string }> = ({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <defs>
      <linearGradient id="gold-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" style={{ stopColor: '#FDE047', stopOpacity: 1 }} />
        <stop offset="100%" style={{ stopColor: '#F59E0B', stopOpacity: 1 }} />
      </linearGradient>
      <filter id="drop-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="1"/>
        <feOffset dx="1" dy="1" result="offsetblur"/>
        <feComponentTransfer>
          <feFuncA type="linear" slope="0.5"/>
        </feComponentTransfer>
        <feMerge>
          <feMergeNode/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    <g style={{ filter: 'url(#drop-shadow)' }}>
      <path d="M9 18V5l12-2v13" stroke="url(#gold-gradient)" fill="url(#gold-gradient)" />
      <circle cx="6" cy="18" r="3" stroke="#A16207" fill="#F59E0B" />
      <circle cx="18" cy="16" r="3" stroke="#A16207" fill="#F59E0B" />
    </g>
  </svg>
);


export function HummingbirdApp() {
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<HummingToSongMatchOutput | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const { toast } = useToast();

  const stopTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  };

  const cleanupRecorder = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    stopTimer();
    mediaRecorderRef.current = null;
    audioChunksRef.current = [];
  };

  useEffect(() => {
    return cleanupRecorder;
  }, []);

  const processAudio = useCallback(async (audioBlob: Blob) => {
    setStatus("loading");
    const reader = new FileReader();
    reader.readAsDataURL(audioBlob);
    reader.onloadend = async () => {
      const base64data = reader.result as string;
      const { data, error } = await getSongFromHumming(base64data);

      if (error || !data) {
        setStatus("error");
        toast({
          variant: "destructive",
          title: "Uh oh! Something went wrong.",
          description: error || "We couldn't identify your song. Please try again.",
        });
      } else {
        setResult(data);
        setStatus("success");
      }
    };
  }, [toast]);

  const startRecording = async () => {
    if (status === 'recording') return;
    setStatus("recording");
    setRecordingTime(0);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };
      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        processAudio(audioBlob);
        stream.getTracks().forEach(track => track.stop()); // Stop microphone access
      };
      mediaRecorderRef.current.start();
      timerIntervalRef.current = setInterval(() => {
        setRecordingTime((prevTime) => prevTime + 1);
      }, 1000);
    } catch (err) {
      console.error("Failed to get media stream:", err);
      setStatus("error");
      toast({
        variant: "destructive",
        title: "Microphone Access Denied",
        description: "Please allow microphone access in your browser settings to use Hummingbird.",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    stopTimer();
  };

  const handleReset = () => {
    setStatus("idle");
    setResult(null);
    setRecordingTime(0);
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col items-center justify-center text-center p-4 w-full max-w-md mx-auto">
      <MusicIcon3D className="w-12 h-12" />
      <h1 className="font-headline text-4xl md:text-5xl font-bold mt-4 text-foreground">
        Hummingbird
      </h1>
      <p className="text-muted-foreground mt-2 text-lg">
        Let's find that song.
      </p>

      <div className="relative my-12 flex items-center justify-center h-48 w-48">
        <RecordButton
          status={status}
          onStart={startRecording}
          onStop={stopRecording}
        />
      </div>

      <div className="w-full min-h-[18rem] flex items-center justify-center">
        {status === "idle" && <IdleState />}
        {status === "recording" && <RecordingState time={formatTime(recordingTime)} />}
        {status === "loading" && <LoadingState />}
        {status === "success" && result && (
          <SuccessState result={result} onReset={handleReset} />
        )}
        {(status === "error") && <ErrorState onReset={handleReset} />}
      </div>
    </div>
  );
}

const RecordButton: FC<{ status: Status; onStart: () => void; onStop: () => void;}> = ({ status, onStart, onStop }) => {
  const isActionable = status === 'idle' || status === 'success' || status === 'error';

  return (
    <>
      {status === "recording" && (
        <>
          <div className="absolute inset-0 bg-primary/20 rounded-full pulse-ring"></div>
          <div className="absolute inset-0 bg-primary/20 rounded-full pulse-ring" style={{ animationDelay: '0.3s' }}></div>
        </>
      )}
      <Button
        aria-label={isActionable ? "Start recording" : "Stop recording"}
        onClick={isActionable ? onStart : onStop}
        disabled={status === 'loading'}
        className={`relative z-10 h-32 w-32 rounded-full transition-all duration-300 ease-in-out shadow-lg hover:scale-105 active:scale-95 flex items-center justify-center
          ${status === 'recording' ? 'bg-destructive hover:bg-destructive/90' : 'bg-primary hover:bg-primary/90'}
          ${status === 'loading' ? 'cursor-not-allowed bg-secondary' : ''}
        `}
      >
        {status === 'loading' && <Loader />}
        {(status === 'idle' || status === 'success' || status === 'error') && <Mic className="h-14 w-14 text-primary-foreground" />}
        {status === 'recording' && <Square className="h-12 w-12 text-primary-foreground" />}
      </Button>
    </>
  );
};

const Loader: FC = () => (
  <div role="status" aria-label="Loading">
    <div className="w-14 h-14 rounded-full border-4 border-muted border-t-primary animate-spin"></div>
    <span className="sr-only">Loading...</span>
  </div>
);

const IdleState: FC = () => (
  <div className="text-center text-muted-foreground animate-in fade-in duration-500">
    <p className="text-lg">Tap the button and hum a tune.</p>
  </div>
);

const RecordingState: FC<{ time: string }> = ({ time }) => (
  <div className="text-center animate-in fade-in duration-500">
    <p className="text-lg text-muted-foreground">Recording...</p>
    <p className="font-headline text-3xl font-bold text-foreground mt-2 tabular-nums">{time}</p>
  </div>
);

const LoadingState: FC = () => (
  <div className="text-center text-muted-foreground animate-in fade-in duration-500">
    <p className="text-lg">Identifying your song...</p>
    <p className="text-sm">This may take a moment.</p>
  </div>
);

const SuccessState: FC<{ result: HummingToSongMatchOutput, onReset: () => void }> = ({ result, onReset }) => (
  <Card className="w-full text-left animate-in fade-in zoom-in-95 duration-500">
    <CardHeader>
      <CardTitle className="font-headline text-2xl">{result.songName}</CardTitle>
      <CardDescription>{result.artistName}</CardDescription>
    </CardHeader>
    <CardContent>
      <p className="text-sm text-muted-foreground">We think this is your song!</p>
    </CardContent>
    <CardFooter className="flex-col sm:flex-row gap-2">
       <Button asChild className="w-full sm:w-auto" variant="secondary">
        <a href={result.musicServiceLink} target="_blank" rel="noopener noreferrer">
          <Play /> Listen Now
        </a>
      </Button>
      <Button onClick={onReset} className="w-full sm:w-auto" variant="outline">
        <RotateCw /> Try Again
      </Button>
    </CardFooter>
  </Card>
);

const ErrorState: FC<{ onReset: () => void }> = ({ onReset }) => (
  <div className="text-center flex flex-col items-center gap-4 animate-in fade-in duration-500">
    <p className="text-lg text-destructive-foreground/80">Couldn't find a match.</p>
    <Button onClick={onReset} variant="secondary">
      <RotateCw /> Try Again
    </Button>
  </div>
);
