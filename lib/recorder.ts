import { acquireTabAudioViaPicker } from '@/lib/tabCapture';

export class AudioRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private stream: MediaStream | null = null;
  private monitorContext: AudioContext | null = null;
  private startedAt = 0;

  get isRecording(): boolean {
    return this.mediaRecorder?.state === 'recording';
  }

  async startTabCapture(): Promise<void> {
    const stream = await acquireTabAudioViaPicker();
    // getDisplayMedia does not mute the tab, so no passthrough monitor needed.
    await this.startStream(stream, false);
  }

  async startMicCapture(): Promise<void> {
    await this.startStream(
      await navigator.mediaDevices.getUserMedia({ audio: true, video: false }),
      false,
    );
  }

  private async startStream(stream: MediaStream, playThroughSpeakers: boolean): Promise<void> {
    this.cleanup();
    this.stream = stream;
    this.chunks = [];

    if (playThroughSpeakers) {
      this.monitorContext = new AudioContext();
      const source = this.monitorContext.createMediaStreamSource(stream);
      source.connect(this.monitorContext.destination);
    }

    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm';

    this.mediaRecorder = new MediaRecorder(stream, { mimeType });
    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) this.chunks.push(event.data);
    };
    this.mediaRecorder.start(1000);
    this.startedAt = Date.now();
  }

  async stop(): Promise<{ blob: Blob; durationMs: number }> {
    if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
      this.cleanup();
      throw new Error('No active recording to stop.');
    }

    const recorder = this.mediaRecorder;
    const durationMs = Date.now() - this.startedAt;

    const blob = await new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        try {
          resolve(new Blob(this.chunks, { type: recorder.mimeType || 'audio/webm' }));
        } catch (error) {
          reject(error);
        }
      };
      recorder.onerror = () => reject(new Error('MediaRecorder error during stop.'));
      recorder.stop();
    });

    this.cleanup();

    if (blob.size === 0) {
      throw new Error('Recording was empty. Try recording for longer.');
    }

    return { blob, durationMs };
  }

  cleanup(): void {
    if (this.monitorContext) {
      void this.monitorContext.close();
      this.monitorContext = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    this.mediaRecorder = null;
    this.chunks = [];
  }
}
