function captureActiveTab(): Promise<MediaStream> {
  return new Promise((resolve, reject) => {
    browser.tabCapture.capture({ audio: true, video: false }, (stream) => {
      const err = browser.runtime.lastError;
      if (err) {
        reject(new Error(err.message));
        return;
      }
      if (!stream) {
        reject(new Error('tabCapture.capture returned no stream'));
        return;
      }
      resolve(stream);
    });
  });
}

async function getUserMediaForTabStream(streamId: string): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    audio: {
      mandatory: {
        chromeMediaSource: 'tab',
        chromeMediaSourceId: streamId,
      },
    },
    video: false,
  } as MediaStreamConstraints);
}

/** Chrome's built-in tab picker — works reliably from the side panel. */
export async function acquireTabAudioViaPicker(): Promise<MediaStream> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      audio: true,
      video: true,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('Permission denied') || message.includes('NotAllowedError')) {
      throw new Error('Tab sharing was cancelled. Click Record Tab again and pick your video/meeting tab.');
    }
    throw error;
  }

  stream.getVideoTracks().forEach((track) => track.stop());

  const audioTracks = stream.getAudioTracks();
  if (audioTracks.length === 0) {
    stream.getTracks().forEach((track) => track.stop());
    throw new Error(
      'No tab audio shared. In the Chrome dialog, pick your YouTube/meeting tab and turn on "Share tab audio".',
    );
  }

  return new MediaStream(audioTracks);
}

export async function acquireTabAudioStream(tabId: number, tabTitle?: string): Promise<MediaStream> {
  const label = tabTitle ? `"${tabTitle}"` : `tab ${tabId}`;

  try {
    const streamId = await browser.tabCapture.getMediaStreamId({ targetTabId: tabId });
    return await getUserMediaForTabStream(streamId);
  } catch (primaryError) {
    const primaryMessage =
      primaryError instanceof Error ? primaryError.message : String(primaryError);

    try {
      await browser.tabs.update(tabId, { active: true });
      await new Promise((resolve) => window.setTimeout(resolve, 150));
      return await captureActiveTab();
    } catch (fallbackError) {
      const fallbackMessage =
        fallbackError instanceof Error ? fallbackError.message : String(fallbackError);

      throw new Error(
        `Silent capture failed for ${label} (${primaryMessage}). Use Record Tab to pick the tab in Chrome's dialog instead.`,
      );
    }
  }
}
