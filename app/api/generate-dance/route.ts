import { generateText } from 'ai'

export async function POST(req: Request) {
  const { imageBase64, model } = await req.json()

  if (!imageBase64) {
    return Response.json({ error: 'No image provided' }, { status: 400 })
  }

  const selectedModel = model || 'google/gemini-2.0-flash-exp-image-generation'
  console.log('[v0] Using model:', selectedModel)

  // 5 distinct disco poses with EXAGGERATED arm and leg movements
  const poses = [
    "RIGHT ARM stretched ALL THE WAY UP to the sky pointing at ceiling, LEFT LEG kicked out to the side, dramatic disco pose",
    "BOTH ARMS flung wide open horizontally like a T-pose, LEGS spread far apart in wide stance, energetic",
    "LEFT ARM raised HIGH above head, RIGHT ARM reaching down to touch RIGHT ANKLE, deep side lunge with bent knee",
    "BOTH ARMS crossed then THROWN outward explosively, JUMPING with BOTH LEGS off the ground, mid-air pose",
    "SQUATTING LOW with knees deeply bent, BOTH ARMS pumping down toward the floor, getting low disco move",
  ]

  const encoder = new TextEncoder()
  
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`))
      }

      try {
        send('status', { message: 'Starting...', progress: 5 })
        
        const frames: string[] = []
        
        for (let i = 0; i < poses.length; i++) {
          const poseDescription = poses[i]
          send('status', { 
            message: `Frame ${i + 1}/${poses.length}: ${poseDescription}`,
            progress: 10 + Math.floor((i / poses.length) * 80)
          })
          
          console.log(`[v0] ${selectedModel} - Generating frame ${i + 1}`)
          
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
                      text: `You are an image editor. Take this photo and TRANSFORM it into a new image where the person is doing this dance pose: "${poseDescription}". 

IMPORTANT: 
- Generate a completely NEW image with the person in the described pose
- Keep the same person (face, hair, body type, clothing)
- Change their body position and pose to match the description
- Use a plain dark/black background
- Output the transformed image`,
                    },
                  ],
                },
              ],
            })

            console.log(`[v0] ${selectedModel} - Frame ${i + 1} files:`, frameResult.files?.length)

            if (frameResult.files && frameResult.files.length > 0) {
              for (const file of frameResult.files) {
                if (file.mediaType?.startsWith('image/') && file.base64) {
                  frames.push(file.base64)
                  send('frame', { 
                    index: i, 
                    total: poses.length,
                    frame: file.base64,
                    message: `Frame ${i + 1} done`,
                    progress: 10 + Math.floor(((i + 1) / poses.length) * 80)
                  })
                  break
                }
              }
            }
          } catch (frameError) {
            console.error(`[v0] ${selectedModel} - Frame ${i + 1} error:`, frameError)
            send('status', { 
              message: `Frame ${i + 1} failed`,
              progress: 10 + Math.floor((i / poses.length) * 80)
            })
          }
        }

        console.log(`[v0] ${selectedModel} - Done. Frames: ${frames.length}`)

        send('complete', { 
          frames,
          frameCount: frames.length,
          message: frames.length > 0 ? `${frames.length} frames` : 'No frames',
        })

        controller.close()
      } catch (error) {
        console.error(`[v0] ${selectedModel} - Error:`, error)
        send('error', { 
          message: error instanceof Error ? error.message : 'Failed'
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
