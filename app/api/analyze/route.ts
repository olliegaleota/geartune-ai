import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
export const runtime = 'edge'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type, image } = body

    if (!type || !image) {
      return NextResponse.json({ error: 'Missing type or image' }, { status: 400 })
    }

    if (!['bike', 'trail'].includes(type)) {
      return NextResponse.json({ error: 'Invalid type' }, { status: 400 })
    }

    const base64Match = image.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/)
    if (!base64Match) {
      return NextResponse.json({ error: 'Invalid image format' }, { status: 400 })
    }

    const mediaType = base64Match[1] as 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif'
    const base64Data = base64Match[2]

    const bikePrompt = `Analyze this mountain bike component image. Respond with ONLY valid JSON in this exact format, no other text:
{
  "component": "specific component name",
  "setup": {
    "sag": "recommended sag % or null",
    "pressure": "recommended PSI or null",
    "rebound": "rebound setting or null",
    "compression": "compression setting or null"
  },
  "wear": {
    "rating": "Good|Fair|Poor|Critical",
    "notes": "brief wear assessment, 1-2 sentences"
  },
  "serviceInterval": "e.g. every 50 hours or 6 months",
  "brandNotes": "brand-specific tip or null"
}`

    const trailPrompt = `Analyze this mountain bike trail feature image. Respond with ONLY valid JSON in this exact format, no other text:
{
  "featureType": "specific feature name (e.g., 'Rock Garden', 'Drop', 'Berm')",
  "difficulty": "Green|Blue|Black|Double Black",
  "technicalAdvice": ["3-4 specific technical tips"],
  "progressionSteps": ["3-4 steps to build up to this feature"],
  "mentalPrep": ["2-3 mental approach tips"],
  "safetyCheck": {
    "appropriate": true,
    "warnings": ["any specific risks or warnings"]
  }
}`

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: mediaType, data: base64Data },
            },
            {
              type: 'text',
              text: type === 'bike' ? bikePrompt : trailPrompt,
            },
          ],
        },
      ],
    })

    const textBlock = response.content.find((c) => c.type === 'text')
    if (!textBlock || textBlock.type !== 'text') {
      return NextResponse.json({ error: 'No response from AI' }, { status: 500 })
    }

    const cleanedText = textBlock.text.replace(/```json|```/g, '').trim()
    const analysis = JSON.parse(cleanedText)

    return NextResponse.json({ success: true, analysis })
  } catch (error: any) {
    console.error('Analysis error:', error)
    return NextResponse.json({ error: error?.message || 'Analysis failed' }, { status: 500 })
  }
}
