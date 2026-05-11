"use client";
import { useParams } from 'next/navigation';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import React, { useEffect, useRef, useState, useContext } from 'react';
import { CoachingExpert } from '@/services/Options';
import Image from 'next/image';
import { UserButton } from '@stackframe/stack';
import { Button } from '@/components/ui/button';
// const UserButton = dynamic(
//   () => import("@stackframe/stack").then(m => m.UserButton),
//   { ssr: false })
import RecordRTC from 'recordrtc';
import { RealtimeTranscriber } from 'assemblyai';
import { ConvertTextToSpeech, getToken } from '@/services/GlobalServices';
import { Loader2Icon } from 'lucide-react';
import { AIModel } from '@/services/GlobalServices';
import ChatBox from './_components/ChatBox';
import { toast } from 'sonner';
import { UserContext } from '@/app/_context/UserContext';
import Webcam from 'react-webcam';



function DiscussionRoom() {
    const{roomid} =useParams();
    const {userData, setUserData} =useContext(UserContext);
    console.log(roomid); 
    const DiscussionRoomData=useQuery(api.DiscussionRoom.GetDiscussionRoom, {id: roomid});
    const [expert, setExpert]=useState();
    const [enableMic,setEnableMic]=useState(false);
    const recorder=useRef(null)
    const realtimeTranscriber=useRef(null);
   const [transcribe, setTranscribe]=useState();
    const [conversation, setConversation]=useState([]);
    const [loading, setLoading] =useState(false);
    const [audioUrl, setAudioUrl]=useState();
    const [enableFeedbackNotes, setEnableFeedbackNotes]=useState(false);
    const UpdateConversation=useMutation(api.DiscussionRoom.UpdateConversation)
    const updateUserToken=useMutation(api.users.UpdateUserToken)
   


    let silenceTimeout;
    let waitForPause;
    let texts={}




    useEffect(()=>{
        if(DiscussionRoomData)
        {
    const Expert =CoachingExpert.find(item=>item.name==DiscussionRoomData.expertName);
    console.log(Expert);
    setExpert(Expert);
  }

    },[DiscussionRoomData])


    const connectToServer=async()=>{
        setEnableMic(true);
        setLoading(true);

        realtimeTranscriber.current=new RealtimeTranscriber({
            token: await getToken(),
            sample_rate:16_000

        })
        realtimeTranscriber.current.on('transcript', async(transcript)=>{
            console.log(transcript)
            let msg=''

            if(transcript.message_type == 'FinalTranscript')
            {
                setConversation(prev=>[...prev,{
                    role:'user',
                    content: transcript.text
                }]);
               await updateUserTokenMathod(transcript.text);
               
                //  const aiResp=await AIModel(DiscussionRoomData.topic,DiscussionRoomData.coachingOption,lastTwoMsg);
                //  console.log(aiResp); 
                // setConversation(prev=>[...prev, aiResp])
            }
            texts[transcript.audio_start]=transcript?.text;
            const keys=Object.keys(texts);
            keys.sort((a,b)=>a-b);

            for (const key of keys) {
                if(texts[key]){
                    msg+=`${texts[key]}`
                }
            }
            setTranscribe(msg);


        })

         await realtimeTranscriber.current.connect();
        setLoading(false);
        setEnableMic(true);
        toast('connected...')
         if(typeof window!== "undefined" && typeof navigator !=="undefined"){
            navigator.mediaDevices.getUserMedia({audio: true})
            .then((stream)=>{
                recorder.current=new RecordRTC(stream,{
                    type: 'audio',
                    mimeType:'audio/webm;codes=pcm',
                    recorderType:RecordRTC.StereoAudioRecorder,
                    timeSlice:250,
                    desiredSampRate: 16000,
                    numberOfAudioChannels:1,
                    bufferSize: 4096,
                    audioBitsPerSecond: 128000,
                    ondataavailable: async(blob)=>{
                        if(!realtimeTranscriber.current) return;
                        clearTimeout(silenceTimeout);
                        const buffer=await blob.arrayBuffer();
                        console.log(buffer)
                        realtimeTranscriber.current.sendAudio(buffer);
                        
                        silenceTimeout =setTimeout(()=>{
                            console.log("User stopped talking");


                        },2000);

                    },
                });
                recorder.current.startRecording();
            })
            .catch((err)=>console.log(err));
        }

    }

    useEffect(()=>{
        clearTimeout(waitForPause);
        async function fetchData (){
         if(conversation [conversation.length -1]?.role=='user'){
          const lastTwoMsg =conversation.slice(-8);
        const aiResp=await AIModel(DiscussionRoomData.topic, DiscussionRoomData.coachingOption, lastTwoMsg);
           const url= await ConvertTextToSpeech(aiResp.content, DiscussionRoomData.expertName);
           console.log(url)
           setAudioUrl(url);
            setConversation(prev =>[...prev, aiResp])
             await updateUserTokenMathod(aiResp.content);
        }
            }
            waitForPause=setTimeout(()=>{
                console.log('WAIT...')
                 fetchData()
            },500)
            console.log(conversation)
            
       
        },[conversation])



 const disconnect = async (e) => {
  e.preventDefault();
  setLoading(true);
    await realtimeTranscriber.current.close();
    realtimeTranscriber.current = null;
    recorder.current.pauseRecording();
    recorder.current = null;
  setEnableMic(false);
  toast('Disconnected!..')

  await  UpdateConversation({
    id: DiscussionRoomData._id,
    conversation: conversation
  })
  setLoading(false);
  setEnableFeedbackNotes(true);
};

const updateUserTokenMathod=async(text)=>{
    const tokenCount=text.trim() ? text.trim().split(/\s+/).length : 0
    const result=await updateUserToken({
        id:userData._id,
        credits: Number(userData.credits) - Number(tokenCount)

    })

    setUserData(prev=>({
        ...prev,
        credits: Number(userData.credits) -Number(tokenCount)
    }))

}



    

   
    return(
        <div className='-mt-12'>
           <h2 className='text-lg font-bold'>{DiscussionRoomData?.coachingOption}</h2>
            
        <div className='mt-5 grid grid-cols-1 lg:grid-cols-3 gap-10'>
           <div className='lg:col-span-2'>
            <div className=' h-[60vh] bg-secondary border rounded-4xl flex flex-col items-center justify-center relative'>
                <Image src={expert?.avatar} alt='Avatar' width={200} height={200}  className='h-[80px] w-[80px] rounded-full object-cover animate-pulse'/>
           <h2 className='text-gray-500'>{expert?.name}</h2>

           <audio src={audioUrl} type="audio/mp3" autoPlay/>
           {/* <div className='p-5 bg-gray-200 px-10 rounded-lg absolute bottom-10 right-10'>
            <UserButton/>
            </div> */}
            <div className='absolute bottom-10 right-10'>
                <Webcam height={80}  
                width={130}
                className='rounded-2xl'/>
            </div>

           </div>
           <div className='mt-5 flex items-center justify-center'>
           
           { !enableMic ?<Button onClick={connectToServer} disabled={loading}>{loading&& <Loader2Icon className='animate-spin'/>}Connect</Button>
             :
             <Button variant="destructive" onClick={disconnect}>{loading&& <Loader2Icon className='animate-spin'/>}Disconnect</Button>}
             </div>
             </div>
             <div>
            <ChatBox conversation={conversation} enableFeedbackNotes={enableFeedbackNotes}
            coachingOption={DiscussionRoomData?.coachingOption}/>
        </div>
        <div>

        </div>
        <h2>{transcribe}</h2>

        </div>
        </div>
    )
}

export default DiscussionRoom












































