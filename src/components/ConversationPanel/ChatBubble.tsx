// renders single chat message in the convo
import { useState, useMemo } from "react";
import Markdown from "markdown-to-jsx";
import Image from "next/image";
import { ConversationMessage } from "@/types/conversation";

interface Props {
  type: 'user' | 'ai';
  message: ConversationMessage;
}

function ModelResponse({ message }: { message: ConversationMessage }) {
  const [value, setValue] = useState<any>([]);

  const { modelName, imageUrl, speed, updatedMessage } = useMemo(() => {
    if (!message.message) return { modelName: "GPT-4o", imageUrl: "/images/OpenAI.png", speed: 0, updatedMessage: "" };
    // Only GPT-4o is supported
    return {
      modelName: "GPT-4o",
      imageUrl: "/images/OpenAI.png",
      speed: 0,
      updatedMessage: message.message
    };
  }, [message.message]);

  if (!message.message) return null;

  return (
    <div className="flex flex-col space-y-2 px-4 py-3 bg-white rounded-2xl shadow-lg border border-indigo-100 max-w-[90%] ml-auto">
      <div className="flex flex-row space-x-2 items-center">
        <div className="w-6 h-6 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full flex items-center justify-center">
          <Image src={imageUrl} height={12} width={12} className="my-auto" alt="AI model logo" />
        </div>
        <p className="text-xs font-semibold text-indigo-700">{modelName}</p>
      </div>
      <div className="text-sm text-gray-800 leading-relaxed">
      <Markdown
        options={{
          overrides: {
            b: {
                component: ({ children, ...props }) => <strong {...props} className="font-semibold">{children}</strong>,
            },
            i: {
                component: ({ children, ...props }) => <em {...props} className="italic">{children}</em>,
            },
            code: {
              component: ({ children, ...props }) => (
                  <pre {...props} className="bg-gray-100 rounded px-2 py-1 my-1 overflow-x-auto">
                    <code className="text-xs text-gray-800 font-mono">{children}</code>
                </pre>
              ),
            },
            ul: {
              component: ({ children, ...props }) => (
                  <ul {...props} className="ml-4 list-disc space-y-1 my-2">
                  {children}
                </ul>
              ),
            },
            li: {
              component: ({ children, ...props }) => (
                  <li {...props} className="text-sm">
                  {children}
                </li>
              ),
            },
            p: {
              component: ({ children, ...props }) => (
                  <p {...props} className="mb-2 last:mb-0">
                  {children}
                </p>
              ),
            },
            h1: {
              component: ({ children, ...props }) => (
                  <h1 {...props} className="text-lg font-bold mb-2 text-indigo-800">
                  {children}
                </h1>
              ),
            },
          },
        }}
      >
        {updatedMessage}
      </Markdown>
      </div>
      {speed > 0 && (
        <div className="flex flex-row justify-between items-center w-full pt-2 border-t border-gray-100">
          <button className="flex flex-row space-x-1 py-1 px-2 rounded-lg hover:bg-indigo-50 transition-colors">
            <svg
              width="12"
              height="12"
              viewBox="0 0 15 15"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="my-auto text-gray-500"
            >
              <path
                d="M5 2V1H10V2H5ZM4.75 0C4.33579 0 4 0.335786 4 0.75V1H3.5C2.67157 1 2 1.67157 2 2.5V12.5C2 13.3284 2.67157 14 3.5 14H11.5C12.3284 14 13 13.3284 13 12.5V2.5C13 1.67157 12.3284 1 11.5 1H11V0.75C11 0.335786 10.6642 0 10.25 0H4.75ZM11 2V2.25C11 2.66421 10.6642 3 10.25 3H4.75C4.33579 3 4 2.66421 4 2.25V2H3.5C3.22386 2 3 2.22386 3 2.5V12.5C3 12.7761 3.22386 13 3.5 13H11.5C11.7761 13 12 12.7761 12 12.5V2.5C12 2.22386 11.7761 2 11.5 2H11Z"
                fill="currentColor"
                fillRule="evenodd"
                clipRule="evenodd"
              ></path>
            </svg>
            <p className="text-xs text-gray-500">Copy</p>
          </button>
          <p className="text-xs font-mono text-gray-400">Speed: {speed.toFixed(2)} tokens/sec</p>
        </div>
      )}
    </div>
  );
}

function UserMessage({ message }: { message: ConversationMessage }) {
  return (
    <div className="flex flex-col space-y-1 px-4 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-2xl shadow-lg max-w-[90%] mr-auto">
      <p className="text-xs font-semibold text-white opacity-90">You</p>
      <p className="text-sm text-white leading-relaxed">{message.message}</p>
    </div>
  );
}

export default function ChatBubble({ type, message }: Props) {
  return (
    <>
      {type === "user" ? <UserMessage message={message} /> : <ModelResponse message={message} />}
    </>
  );
}
