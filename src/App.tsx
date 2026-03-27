import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Play, Pause, RotateCcw, SkipBack, SkipForward, Upload, Keyboard, Type, Gauge } from "lucide-react";

function tokenize(text: string): string[] {
  return text
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

function getPivotIndex(word: string): number {
  const len = word.length;
  if (len <= 1) return 0;
  if (len <= 5) return 1;
  if (len <= 9) return 2;
  if (len <= 13) return 3;
  return 4;
}

function splitForPivot(word: string): { left: string; pivot: string; right: string } {
  const clean = word || "";
  const pivot = Math.min(getPivotIndex(clean), Math.max(clean.length - 1, 0));
  return {
    left: clean.slice(0, pivot),
    pivot: clean.charAt(pivot) || "",
    right: clean.slice(pivot + 1),
  };
}

function delayMultiplier(word: string): number {
  let mult = 1;
  if (word.length >= 8) mult += 0.2;
  if (/[,:;]/.test(word)) mult += 0.2;
  if (/[.!?]/.test(word)) mult += 0.5;
  if (/[-—]/.test(word)) mult += 0.15;
  return mult;
}

function runSelfTests() {
  console.assert(tokenize(" one   two\nthree ").join("|") === "one|two|three", "tokenize should normalize whitespace");
  console.assert(getPivotIndex("a") === 0, "single letter pivot should be index 0");
  console.assert(getPivotIndex("read") === 1, "short words should pivot near the front");
  const parts = splitForPivot("reading");
  console.assert(parts.left === "re" && parts.pivot === "a" && parts.right === "ding", "splitForPivot should split around pivot");
  console.assert(delayMultiplier("hello.") > delayMultiplier("hello"), "punctuation should increase delay");
}

const sampleText = `Rapid Serial Visual Presentation is a speed-reading method that shows one word at a time in a fixed position. This reduces eye movement and can help you read quickly while maintaining focus. Adjust the words per minute, pause when needed, and jump backward or forward to review the text.`;

export default function RSVPReaderApp() {
  const [sourceText, setSourceText] = useState(sampleText);
  const words = useMemo(() => tokenize(sourceText), [sourceText]);
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [wpm, setWpm] = useState(350);
  const [chunkSize, setChunkSize] = useState(1);
  const [autoPauseOnPunctuation, setAutoPauseOnPunctuation] = useState(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const didRunTestsRef = useRef(false);

  const safeIndex = Math.min(index, Math.max(words.length - 1, 0));
  const currentChunk = useMemo(() => {
    if (!words.length) return "";
    return words.slice(safeIndex, safeIndex + chunkSize).join(" ");
  }, [words, safeIndex, chunkSize]);

  const parts = splitForPivot(currentChunk);
  const progress = words.length ? ((safeIndex + 1) / words.length) * 100 : 0;
  const baseDelay = 60000 / Math.max(wpm, 50);
  const currentDisplayIndex = words.length ? Math.min(safeIndex + 1, words.length) : 0;
  const remainingWords = words.length ? Math.max(words.length - currentDisplayIndex, 0) : 0;
  const estimatedMinutes = words.length ? words.length / Math.max(wpm, 50) : 0;

  useEffect(() => {
    if (!didRunTestsRef.current) {
      runSelfTests();
      didRunTestsRef.current = true;
    }
  }, []);

  useEffect(() => {
    if (!isPlaying || !words.length) return;
    if (safeIndex >= words.length) {
      setIsPlaying(false);
      return;
    }

    const currentWord = words[safeIndex] ?? "";
    const multiplier = autoPauseOnPunctuation ? delayMultiplier(currentWord) : 1;
    const delay = baseDelay * multiplier * chunkSize;

    timerRef.current = window.setTimeout(() => {
      setIndex((prev) => {
        const next = prev + chunkSize;
        if (next >= words.length) {
          setIsPlaying(false);
          return Math.max(words.length - 1, 0);
        }
        return next;
      });
    }, delay);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [isPlaying, safeIndex, words, baseDelay, chunkSize, autoPauseOnPunctuation]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tagName = target?.tagName;
      if (tagName === "TEXTAREA" || tagName === "INPUT") {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        if (!words.length) return;
        setIsPlaying((p) => !p);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setIsPlaying(false);
        setIndex((i) => Math.min(i + chunkSize, Math.max(words.length - 1, 0)));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIsPlaying(false);
        setIndex((i) => Math.max(i - chunkSize, 0));
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        setIsPlaying(false);
        setIndex(0);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [words.length, chunkSize]);

  useEffect(() => {
    if (safeIndex >= words.length && words.length > 0) {
      setIndex(Math.max(words.length - 1, 0));
      setIsPlaying(false);
    }
  }, [words.length, safeIndex]);

  const onUploadFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      setSourceText(text);
      setIndex(0);
      setIsPlaying(false);
      event.target.value = "";
    } catch {
      event.target.value = "";
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="rounded-2xl shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-2xl">RSVP Reader</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  One word at a time, centered on a fixed pivot for faster reading.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="rounded-xl px-3 py-1">
                  {words.length} words
                </Badge>
                <Badge variant="secondary" className="rounded-xl px-3 py-1">
                  ~{estimatedMinutes.toFixed(1)} min
                </Badge>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="rounded-2xl border bg-muted/20 p-4 md:p-6">
              <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>Progress</span>
                <span>
                  {currentDisplayIndex} / {words.length}
                </span>
              </div>
              <Progress value={progress} className="mb-6 h-2" />

              <div className="relative flex min-h-[280px] items-center justify-center overflow-hidden rounded-2xl border bg-background px-4">
                <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-red-500/70" />

                {words.length ? (
                  <div className="grid grid-cols-[1fr_auto_1fr] items-baseline font-mono text-4xl font-semibold tracking-tight md:text-6xl">
                    <span className="justify-self-end text-right text-foreground/85">{parts.left}</span>
                    <span className="text-red-500">{parts.pivot}</span>
                    <span className="justify-self-start text-left text-foreground/85">{parts.right}</span>
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground">Paste text to start reading.</div>
                )}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
              <Button className="rounded-2xl" onClick={() => setIndex(0)} variant="secondary">
                <RotateCcw className="mr-2 h-4 w-4" /> Reset
              </Button>
              <Button
                className="rounded-2xl"
                onClick={() => {
                  if (!words.length) return;
                  setIsPlaying((p) => !p);
                }}
              >
                {isPlaying ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
                {isPlaying ? "Pause" : "Play"}
              </Button>
              <Button
                className="rounded-2xl"
                variant="secondary"
                onClick={() => {
                  setIsPlaying(false);
                  setIndex((i) => Math.max(i - chunkSize * 10, 0));
                }}
              >
                <SkipBack className="mr-2 h-4 w-4" /> Back 10
              </Button>
              <Button
                className="rounded-2xl"
                variant="secondary"
                onClick={() => {
                  setIsPlaying(false);
                  setIndex((i) => Math.min(i + chunkSize * 10, Math.max(words.length - 1, 0)));
                }}
              >
                <SkipForward className="mr-2 h-4 w-4" /> Forward 10
              </Button>
              <Button className="rounded-2xl" variant="outline" onClick={() => fileInputRef.current?.click()}>
                <Upload className="mr-2 h-4 w-4" /> Load file
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.text"
                className="hidden"
                onChange={onUploadFile}
              />
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6">
          <Card className="rounded-2xl shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Gauge className="h-5 w-5" /> Controls
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Words per minute</Label>
                  <span className="text-sm text-muted-foreground">{wpm} WPM</span>
                </div>
                <Slider value={[wpm]} min={50} max={1000} step={10} onValueChange={(v) => setWpm(v[0])} />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Chunk size</Label>
                  <span className="text-sm text-muted-foreground">
                    {chunkSize} word{chunkSize > 1 ? "s" : ""}
                  </span>
                </div>
                <Slider value={[chunkSize]} min={1} max={4} step={1} onValueChange={(v) => setChunkSize(v[0])} />
              </div>

              <div className="flex items-center justify-between rounded-2xl border p-3">
                <div>
                  <div className="font-medium">Extra pause on punctuation</div>
                  <div className="text-sm text-muted-foreground">Slows slightly on commas and sentence endings.</div>
                </div>
                <Button
                  variant={autoPauseOnPunctuation ? "default" : "secondary"}
                  className="rounded-xl"
                  onClick={() => setAutoPauseOnPunctuation((v) => !v)}
                >
                  {autoPauseOnPunctuation ? "On" : "Off"}
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border p-3">
                  <div className="mb-1 text-xs text-muted-foreground">Current word</div>
                  <div className="text-lg font-semibold">{currentDisplayIndex}</div>
                </div>
                <div className="rounded-2xl border p-3">
                  <div className="mb-1 text-xs text-muted-foreground">Remaining</div>
                  <div className="text-lg font-semibold">{remainingWords}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Type className="h-5 w-5" /> Text source
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                value={sourceText}
                onChange={(e) => {
                  setSourceText(e.target.value);
                  setIndex(0);
                  setIsPlaying(false);
                }}
                className="min-h-[220px] rounded-2xl"
                placeholder="Paste your article, notes, or chapter here..."
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  className="rounded-2xl"
                  onClick={() => {
                    setSourceText(sampleText);
                    setIndex(0);
                    setIsPlaying(false);
                  }}
                >
                  Use sample text
                </Button>
                <Button
                  variant="outline"
                  className="rounded-2xl"
                  onClick={() => {
                    setSourceText("");
                    setIndex(0);
                    setIsPlaying(false);
                  }}
                >
                  Clear
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Keyboard className="h-5 w-5" /> Shortcuts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2 text-sm text-muted-foreground">
                <div>
                  <span className="font-medium text-foreground">Space</span> — Play or pause
                </div>
                <div>
                  <span className="font-medium text-foreground">← / →</span> — Step backward or forward
                </div>
                <div>
                  <span className="font-medium text-foreground">R</span> — Reset to the beginning
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
