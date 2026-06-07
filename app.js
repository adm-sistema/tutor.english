// -------------------------------------------------------------
// CONFIGURAÇÃO DA SUA API (Groq ativa e ultra rápida)
// -------------------------------------------------------------
const API_KEY = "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"; 

// Elementos da tela
const botaoMic = document.getElementById('btn-microfone');
const statusText = document.getElementById('status-text');
const appContainer = document.querySelector('.app-container');
const statusIcon = document.querySelector('.status-icon');

// Configurar os recursos de voz nativos do navegador
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;

let recognition;
let estouGravando = false;
let primeiraMensagem = true;

// 1. FUNÇÃO PARA A IA FALAR (Foco em clareza)
function professorFalar(texto) {
    if (!synth) return;
    synth.cancel(); 
    
    const utterance = new SpeechSynthesisUtterance(texto);
    const voices = synth.getVoices();
    
    // Tenta pegar a voz do Google ou Microsoft que são mais limpas
    const premiumVoice = voices.find(v => 
        v.lang.startsWith('en-US') && 
        (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Microsoft'))
    );
    
    if (premiumVoice) {
        utterance.voice = premiumVoice;
    } else {
        utterance.lang = 'en-US';
    }
    
    utterance.rate = 0.95; 

    utterance.onend = () => {
        if (statusIcon) statusIcon.innerText = "🤖";
        if (appContainer) appContainer.classList.remove('thinking');
    };
    synth.speak(utterance);
}

if (synth && synth.onvoiceschanged !== undefined) {
    synth.onvoiceschanged = () => { synth.getVoices(); };
}

// 2. FUNÇÃO DA IA - MODELO ULTRA RÁPIDO E ADAPTÁVEL
async function enviarParaOProfessor(textoUsuario) {
    const url = "https://api.groq.com/openai/v1/chat/completions";
    
    const promptSistema = `
You are a human-like, friendly English conversational partner. Keep responses short and highly natural (max 20 words).

RULES:
1. If the user asks a question in Portuguese, reply directly and shortly in Portuguese, then add a tiny conversational line in English.
2. If the user speaks in English but makes a pronunciation/grammar mistake, put a 2-word correction in Portuguese in parentheses at the start, then chat in English.
3. If they speak perfect English, just keep the chat moving naturally with a quick question.
- Do not list steps, phases, or use formal teacher language. Just talk like a human.
`;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_KEY}`
            },
            body: JSON.stringify({
                model: "llama-3.1-8b-instant", // Modelo focado em resposta em milissegundos
                messages: [
                    { role: "system", content: promptSistema },
                    { role: "user", content: textoUsuario }
                ],
                temperature: 0.6
            })
        });

        if (!response.ok) throw new Error("Erro na resposta");

        const dados = await response.json();
        const respostaDaIA = dados.choices[0].message.content;

        if (statusIcon) statusIcon.innerText = "👨‍🏫";
        
        if (primeiraMensagem) {
            statusText.innerHTML = "";
            primeiraMensagem = false;
        }

        statusText.innerHTML += `<br><br><strong style="color: #38bdf8;">Tutor:</strong> ${respostaDaIA}`;
        
        const avatarArea = document.querySelector('.avatar-area');
        if (avatarArea) avatarArea.scrollTop = avatarArea.scrollHeight;

        professorFalar(respostaDaIA);

    } catch (erro) {
        console.error("Erro:", erro);
        statusText.innerHTML += "<br><br><span style='color: #ef4444;'>Ops! Pode falar de novo?</span>";
        if (appContainer) appContainer.classList.remove('thinking');
    }
}

// 3. ATIVAÇÃO DO MICROFONE BILÍNGUE (Foco inicial no PT-BR para aceitar comandos e dúvidas)
if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = 'pt-BR'; // Mudança cirúrgica para capturar suas dúvidas e falas sem travar
    recognition.continuous = false;

    recognition.onstart = () => {
        estouGravando = true;
        if (appContainer) {
            appContainer.classList.add('listening');
            appContainer.classList.remove('thinking');
        }
        if (statusIcon) statusIcon.innerText = "🎙️";
        if (synth) synth.cancel(); 
    };

    recognition.onend = () => {
        estouGravando = false;
        if (appContainer) {
            appContainer.classList.remove('listening');
        }
    };

    recognition.onresult = (event) => {
        const textoFalado = event.results[0][0].transcript;
        if (statusIcon) statusIcon.innerText = "🤔";
        
        if (primeiraMensagem) {
            statusText.innerHTML = "";
            primeiraMensagem = false;
        }

        statusText.innerHTML += `<br><br><strong style="color: #a855f7;">Você:</strong> "${textoFalado}"`;
        
        const avatarArea = document.querySelector('.avatar-area');
        if (avatarArea) avatarArea.scrollTop = avatarArea.scrollHeight;

        if (appContainer) appContainer.classList.add('thinking');
        enviarParaOProfessor(textoFalado);
    };

    recognition.onerror = () => {
        if (statusIcon) statusIcon.innerText = "❌";
        if (appContainer) appContainer.classList.remove('listening', 'thinking');
    };
} else {
    statusText.innerText = "Navegador incompatível. Use o Google Chrome.";
}

// 4. VÍNCULO DO CLIQUE NO BOTÃO
if (botaoMic) {
    botaoMic.addEventListener('click', () => {
        if (!recognition) return;
        if (estouGravando) {
            recognition.stop();
        } else {
            recognition.start();
        }
    });
}