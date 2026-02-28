import { NextResponse } from 'next/server';
import ytdl from 'ytdl-core';

export async function POST(req: Request) {
  try {
    const { url } = await req.json();

    if (!ytdl.validateURL(url)) {
      return NextResponse.json({ error: 'Invalid YouTube URL' }, { status: 400 });
    }

    const info = await ytdl.getInfo(url);
    
    // In a real app, we'd fetch the transcript. 
    // ytdl-core doesn't easily get transcripts, but we can get the description and metadata.
    // For a demo, we'll use the description and some mock transcript data if needed, 
    // or just rely on metadata for now.
    
    const videoData = {
      title: info.videoDetails.title,
      description: info.videoDetails.description,
      duration: parseInt(info.videoDetails.lengthSeconds),
      thumbnail: info.videoDetails.thumbnails[info.videoDetails.thumbnails.length - 1].url,
      author: info.videoDetails.author.name,
    };

    return NextResponse.json(videoData);
  } catch (error: any) {
    console.error('Error fetching video info:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
