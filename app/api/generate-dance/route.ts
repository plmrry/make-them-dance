import { generateText } from 'ai'

export async function POST(req: Request) {
  const { imageBase64, danceStyle } = await req.json()

  if (!imageBase64) {
    return Response.json({ error: 'No image provided' }, { status: 400 })
  }

  const dancePrompts = {
    disco: [
      "person doing a disco point pose with right arm extended up and left arm at hip",
      "person doing a disco pose with both arms pointing diagonally, legs spread",
      "person in disco stance with one knee bent, arms crossed at chest",
      "person pointing to the sky with one arm, other arm behind back, leaning",
    ],
    robot: [
      "person in robot dance pose, arms bent at 90 degrees, head tilted",
      "person doing mechanical robot move, one arm extended, body stiff",
      "person in robot stance, both arms at different angles, frozen mid-motion",
      "person doing robot isolation, body parts in angular positions",
    ],
    hiphop: [
      "person in hip hop stance, one arm raised, knees bent, leaning back",
      "person doing hip hop freeze pose, body low to ground, arm supporting",
      "person in b-boy stance, one leg extended, arms balanced",
      "person hitting hip hop pose with crossed arms and wide stance",
    ],
    silly: [
      "person doing an exaggerated silly walk with knees high",
      "person in funny pose with arms flailing and surprised expression",
      "person doing the worm dance move on floor",
      "person in ridiculous contorted dance pose with twisted limbs",
    ],
  }

  const style = danceStyle as keyof typeof dancePrompts || 'disco'
  const poses = dancePrompts[style]

  try {
    // Generate multiple dance frame descriptions using AI
    const { text } = await generateText({
      model: 'openai/gpt-5-mini',
      system: `You are an expert at describing dance poses for image generation. 
Given an input image of a person, describe 6 different dance poses that would create a fun animated sequence.
Each pose should flow naturally into the next to create a dancing loop.
Output ONLY a JSON array of 6 pose descriptions, nothing else.
Make the poses energetic and fun!`,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              image: imageBase64,
            },
            {
              type: 'text',
              text: `Based on this person, create 6 ${style} dance pose descriptions. 
Base the poses on these examples but make them specific to this person:
${poses.join('\n')}

Output as a JSON array of 6 strings, each describing a distinct dance pose.`,
            },
          ],
        },
      ],
    })

    // Parse the dance poses
    let dancePoses: string[]
    try {
      dancePoses = JSON.parse(text)
    } catch {
      // Fallback to default poses if parsing fails
      dancePoses = [
        ...poses,
        poses[0],
        poses[1],
      ]
    }

    // Generate dance frame images using a multimodal model
    const frames: string[] = []
    
    for (let i = 0; i < Math.min(dancePoses.length, 6); i++) {
      const frameResult = await generateText({
        model: 'google/gemini-3.1-flash-image-preview',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                image: imageBase64,
              },
              {
                type: 'text',
                text: `Transform this person into a dancing pose: ${dancePoses[i]}. 
Keep the same person, same face, same clothing, but change their body position to match the dance pose.
The background should be a simple solid color. Make it look fun and energetic!
Generate an image showing this dance pose.`,
              },
            ],
          },
        ],
      })

      // Extract generated image if available
      if (frameResult.images && frameResult.images.length > 0) {
        frames.push(frameResult.images[0].base64)
      }
    }

    // If we didn't get enough frames, we'll return what we have
    // The client can handle creating a GIF with fewer frames
    return Response.json({ 
      frames,
      poses: dancePoses,
      message: frames.length > 0 
        ? `Generated ${frames.length} dance frames!` 
        : 'Image generation not available. Try using the demo mode!',
    })

  } catch (error) {
    console.error('Error generating dance:', error)
    return Response.json({ 
      error: 'Failed to generate dance frames',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
