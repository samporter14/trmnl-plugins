# Postcard from Mars

The newest raw photo from NASA's Curiosity or Perseverance rover, with the sol (Mars day), the camera, the Earth date
it was taken, how long ago that was, and the rover's local solar time.

## Settings

- **Rover**: whichever sent the newest photo (default), Curiosity, or Perseverance.
- **Cameras**: landscape cameras (Navcam, Mastcam / Mastcam-Z), or also the hazard and arm cameras (Hazcams, MAHLI, WATSON).
  Laser-spectrometer close-ups (ChemCam/SuperCam RMI), the sky camera and the sample-tube camera are always left out:
  they are too dark or low in contrast to read on e-ink. Only left-eye frames are requested; the right eye is a near-duplicate stereo view.

## Data

- Curiosity: `mars.nasa.gov/api/v1/raw_image_items` (Mars Science Laboratory raw images).
- Perseverance: `mars.nasa.gov/rss/api/?feed=raw_images&category=mars2020`.

Both are keyless public feeds. Images: NASA/JPL-Caltech (with MSSS or ASU for some cameras), credited on screen.

Raw images are unprocessed and are published hours to weeks after they are taken, so the screen shows the newest
*published* photo, not a live view. Each rover's feed can lag; when one is behind, "whichever sent the newest photo"
will keep showing the other rover.

The transform (`transform.js`) keeps full frames, sorts by time taken and shows the most recent; it makes no extra requests.
If one feed fails to answer, the other still renders.

Unofficial; not affiliated with or endorsed by NASA or JPL.
