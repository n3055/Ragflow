from datetime import datetime
import json
import os
from fastapi import FastAPI, HTTPException, status, Request, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from langchain_core.messages import HumanMessage, AIMessage
from charbot import RAGChatbot 


DATA_FILE = "chats.json"
UPLOAD_DIR = "uploads"


os.makedirs(UPLOAD_DIR, exist_ok=True)
if not os.path.exists(DATA_FILE):
    with open(DATA_FILE, "w") as f:
        json.dump({}, f)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def load_data() -> dict:
    with open(DATA_FILE, "r") as f:
        return json.load(f)

def save_data(data: dict):
    with open(DATA_FILE, "w") as f:
        json.dump(data, f, default=str, indent=2)

def create_chat(chat_id, first_message, file_name=None):
    data = load_data()
    data[chat_id] = {
        "fileName": file_name,
        "createdAt": datetime.utcnow().isoformat(),
        "lastMessage": first_message,
        "messageCount": 1,
        "messages": [{"type": "human", "text": first_message}],
    }
    save_data(data)

def get_chat(chat_id):
    data = load_data()
    return data.get(chat_id, {}).get("messages")

def append_message(chat_id, message):
    data = load_data()
    if chat_id in data:
        data[chat_id]["messages"].append(message)
        data[chat_id]["lastMessage"] = message["text"]
        data[chat_id]["messageCount"] = len(data[chat_id]["messages"])
    else:
        data[chat_id] = {
            "messages": [message],
            "lastMessage": message["text"],
            "messageCount": 1,
            "createdAt": datetime.utcnow().isoformat(),
        }
    save_data(data)

def get_all_conversations():
    data = load_data()
    conversations = []
    for cid, val in data.items():
        conversations.append({
            "id": cid,
            "fileName": val.get("fileName"),
            "lastMessage": val.get("lastMessage"),
            "timestamp": val.get("createdAt"),
            "messageCount": val.get("messageCount", 0),
        })
    return conversations


@app.post("/UploadFile")
async def new_chat(file: UploadFile):
    """Upload a file and initialize a chatbot conversation."""
    try:
        contents = await file.read()
        filepath = os.path.join(UPLOAD_DIR, file.filename)
        with open(filepath, "wb") as f:
            f.write(contents)
        chat_id = "chat_" + datetime.now().strftime("%Y%m%d-%H%M%S")
        chatbot = RAGChatbot(filepath, chat_id)
        create_chat(chat_id, "Hi", file.filename)
        append_message(chat_id, {"type": "ai", "text": "Hello! How can I assist you today?"})
        return {"msg": f"File '{file.filename}' uploaded and chatbot initialized.", "chat_id": chat_id}
    except Exception as e:
        print(e)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))

@app.post("/chat")
async def chat(chat_id: str, question: str):
    """Send a message to the chatbot and get a response."""
    if not chat_id or not question:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="chat_id and question are required parameters.",
        )
    try:
        chatbot = RAGChatbot("", chat_id)
        mem_chat = []
        json_chat = get_chat(chat_id) or []
        for msg in json_chat:
            if msg["type"] == "human":
                mem_chat.append(HumanMessage(content=msg["text"]))
            else:
                mem_chat.append(AIMessage(content=msg["text"]))

        response = chatbot.invoke(question, mem_chat)

        append_message(chat_id, {"type": "human", "text": question})
        append_message(chat_id, {"type": "ai", "text": response})

        return {"answer": response}
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))

@app.get("/get_conversations")
async def get_conversations():
    """List all conversations."""
    try:
        return {"conversations": get_all_conversations()}
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))

@app.get("/get_chat_by_id")
async def get_chat_by_id(chat_id: str):
    """Get all messages from a chat."""
    if not chat_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="chat_id is a required parameter.",
        )
    try:
        messages = get_chat(chat_id)
        return {"messages": messages}
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
