import { generateText } from 'ai'

export async function POST(req: Request) {
  const { imageBase64, danceStyle, model } = await req.json()

  if (!imageBase64) {
    return Response.json({ error: 'No image provided' }, { status: 400 })
  }

  const selectedModel = model || 'google/gemini-2.0-flash-exp-image-generation'
  console.log('[v0] Using model:', selectedModel)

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

  // Create a streaming response
  const encoder = new TextEncoder()
  
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`))
      }

      try {
        send('status', { message: 'Analyzing your image...', progress: 10 })
        
        const frames: string[] = []
        
        for (let i = 0; i < poses.length; i++) {
          const poseDescription = poses[i]
          send('status', { 
            message: `Generating frame ${i + 1} of ${poses.length}: ${poseDescription}`,
            progress: 20 + Math.floor((i / poses.length) * 60)
          })
          
          try {
            const frameResult = await generateText({
              model: selectedModel,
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
                      text: `Look at this person in the image. Generate a new image showing this same person in this dance pose: "${poseDescription}". 
Keep the person's face, clothing, and appearance exactly the same. Only change their body position to match the dance pose.
Use a simple dark background. Make the pose energetic and fun!`,
                    },
                  ],
                },
              ],
            })

            if (frameResult.files && frameResult.files.length > 0) {
              for (const file of frameResult.files) {
                if (file.mediaType?.startsWith('image/') && file.base64) {
                  frames.push(file.base64)
                  send('frame', { 
                    index: i, 
                    total: poses.length,
                    message: `Frame ${i + 1} generated successfully`
                  })
                  break
                }
              }
            }
          } catch (frameError) {
            send('status', { 
              message: `Frame ${i + 1} failed, continuing...`,
              progress: 20 + Math.floor((i / poses.length) * 60)
            })
          }
        }

        send('status', { 
          message: frames.length > 0 ? 'Preparing frames for GIF creation...' : 'Using demo mode (AI frames unavailable)',
          progress: 85 
        })

        send('complete', { 
          frames,
          poses,
          message: frames.length > 0 
            ? `Generated ${frames.length} dance frames!` 
            : 'Image generation not available. Using demo mode!',
        })

        controller.close()
      } catch (error) {
        send('error', { 
          message: error instanceof Error ? error.message : 'Failed to generate dance frames'
        })
        controller.close()
      }
    }
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
