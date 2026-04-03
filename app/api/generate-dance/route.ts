import { generateText } from 'ai'

export async function POST(req: Request) {
  console.log('[v0] generate-dance API called')
  
  const { imageBase64, danceStyle } = await req.json()
  console.log('[v0] Received danceStyle:', danceStyle)
  console.log('[v0] Image base64 length:', imageBase64?.length || 0)

  if (!imageBase64) {
    console.log('[v0] Error: No image provided')
    return Response.json({ error: 'No image provided' }, { status: 400 })
  }

  const dancePrompts = {
    disco: [
      "person doing a disco point pose with right arm extended up",
      "person with both arms pointing diagonally in disco stance",
      "person in disco pose with one knee bent, arms crossed",
      "person pointing to the sky, leaning back in disco style",
    ],
    robot: [
      "person in robot dance pose, arms bent at 90 degrees",
      "person doing mechanical robot move, one arm extended stiff",
      "person in robot stance, angular arm positions",
      "person doing robot isolation with stiff body",
    ],
    hiphop: [
      "person in hip hop stance with knees bent, leaning",
      "person doing hip hop freeze pose, low stance",
      "person in b-boy stance with arms balanced",
      "person hitting hip hop pose with wide stance",
    ],
    silly: [
      "person doing silly walk with knees high",
      "person in funny pose with arms flailing",
      "person in ridiculous contorted dance pose",
      "person doing exaggerated goofy dance move",
    ],
  }

  const style = (danceStyle as keyof typeof dancePrompts) || 'disco'
  const poses = dancePrompts[style]
  console.log('[v0] Using dance style:', style)
  console.log('[v0] Number of poses:', poses.length)

  try {
    // Generate dance frame images using Gemini's multimodal image generation
    const frames: string[] = []
    
    for (let i = 0; i < poses.length; i++) {
      console.log(`[v0] Generating frame ${i + 1}/${poses.length}: ${poses[i]}`)
      
      try {
        const frameResult = await generateText({
          model: 'google/gemini-3.1-flash-image-preview',
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'image',
                  image: `data:image/jpeg;base64,${imageBase64}`,
                },
                {
                  type: 'text',
                  text: `Look at this person in the image. Generate a new image showing this same person in this dance pose: "${poses[i]}". 
Keep the person's face, clothing, and appearance exactly the same. Only change their body position to match the dance pose.
Use a simple dark background. Make the pose energetic and fun!`,
                },
              ],
            },
          ],
        })

        console.log(`[v0] Frame ${i + 1} result - text length:`, frameResult.text?.length || 0)
        console.log(`[v0] Frame ${i + 1} result - files:`, frameResult.files?.length || 0)
        console.log(`[v0] Frame ${i + 1} result - finishReason:`, frameResult.finishReason)

        // Extract generated image from files array
        if (frameResult.files && frameResult.files.length > 0) {
          for (const file of frameResult.files) {
            console.log(`[v0] Frame ${i + 1} file - mediaType:`, file.mediaType)
            if (file.mediaType?.startsWith('image/') && file.base64) {
              console.log(`[v0] Frame ${i + 1} - Found image, base64 length:`, file.base64.length)
              frames.push(file.base64)
              break
            }
          }
        } else {
          console.log(`[v0] Frame ${i + 1} - No files in response`)
        }
      } catch (frameError) {
        console.error(`[v0] Error generating frame ${i + 1}:`, frameError)
      }
    }

    console.log('[v0] Total frames generated:', frames.length)

    // Return frames (client will handle the case with no frames)
    return Response.json({ 
      frames,
      poses,
      message: frames.length > 0 
        ? `Generated ${frames.length} dance frames!` 
        : 'Image generation not available. Using demo mode!',
    })

  } catch (error) {
    console.error('[v0] Error in generate-dance:', error)
    return Response.json({ 
      error: 'Failed to generate dance frames',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
