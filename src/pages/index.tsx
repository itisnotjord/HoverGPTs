import { useState, useRef } from "react";
import Link from "next/link";
import ConversationPanel from "@/components/ConversationPanel";

export default function Home() {
  const [messageMode, setMessageMode] = useState<boolean>(true);


  return (
    <>
      <ConversationPanel />
    </>
  );
}
