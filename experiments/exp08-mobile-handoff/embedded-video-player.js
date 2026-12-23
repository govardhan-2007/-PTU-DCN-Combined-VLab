// Embedded videos are loaded on demand and exposed to the player as local Blob URLs.
(() => {
  const urls = new Map();
  const loading = new Map();

  window.registerLessonVideo = (index, base64) => {
    if (urls.has(index)) return;
    const chunks = [];
    for (let offset = 0; offset < base64.length; offset += 32768) {
      const binary = atob(base64.slice(offset, offset + 32768));
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      chunks.push(bytes);
    }
    urls.set(index, URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' })));
  };

  function loadVideo(index) {
    if (urls.has(index)) return Promise.resolve(urls.get(index));
    if (!loading.has(index)) {
      const promise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = `embedded-videos/lesson-${index + 1}.js`;
        script.onload = () => {
          script.remove();
          if (urls.has(index)) resolve(urls.get(index));
          else reject(new Error('Video data was not registered.'));
        };
        script.onerror = () => { script.remove(); reject(new Error('Video script could not be loaded.')); };
        document.head.appendChild(script);
      });
      loading.set(index, promise);
      promise.catch(() => loading.delete(index));
    }
    return loading.get(index);
  }

  window.mountLessonVideo = (video) => {
    if (!video) return;
    const index = Number(video.dataset.embeddedLesson);
    loadVideo(index).then((url) => {
      if (video.isConnected) video.src = url;
    }).catch(() => {
      if (video.isConnected) {
        const message = document.createElement('p');
        message.textContent = 'The embedded video could not be loaded. Please check the project files.';
        video.replaceWith(message);
      }
    });
  };
})();
