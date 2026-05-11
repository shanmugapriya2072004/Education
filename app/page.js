"use client";
import Image from "next/image";
import {Button} from "@/components/ui/button";
import  {UserButton} from "@stackframe/stack"

export default function Home() {
  return (
    <div>
      <h1>Shanmugapriya</h1>
      <Button varient={'destructive'}>Subscribe</Button>
      <UserButton/>
      </div>
     )
     }