
import React, { useState, useEffect } from 'react';
import CopyIcon from './icons/CopyIcon';

interface CredentialsInputProps {
    onSave: (apiKey: string, clientId: string) => void;
}

const CredentialsInput: React.FC<CredentialsInputProps> = ({ onSave }) => {
    const [apiKey, setApiKey] = useState('');
    const [clientId, setClientId] = useState('');
    const [origin, setOrigin] = useState('');
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        setOrigin(window.location.origin);
    }, []);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (apiKey.trim() && clientId.trim()) {
            onSave(apiKey.trim(), clientId.trim());
        }
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(origin);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="max-w-2xl mx-auto text-center p-8 bg-card rounded-xl shadow-lg border border-border">
            <h2 className="text-3xl font-bold mb-3">Setup Required</h2>
            <p className="text-text-secondary mb-6">
                To connect to your YouTube account, this app needs credentials to use Google's APIs. Please provide your YouTube Data API Key and OAuth 2.0 Client ID.
            </p>
            
            <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-left">
                <div>
                    <label htmlFor="api-key" className="block text-sm font-medium text-text-secondary mb-1">YouTube Data API Key</label>
                    <input
                        id="api-key"
                        type="password"
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder="Enter your API Key"
                        required
                        className="w-full bg-secondary border border-border rounded-lg p-2.5 text-text-primary focus:ring-primary focus:border-primary transition"
                    />
                </div>
                <div>
                     <label htmlFor="client-id" className="block text-sm font-medium text-text-secondary mb-1">Google Client ID</label>
                    <input
                        id="client-id"
                        type="password"
                        value={clientId}
                        onChange={(e) => setClientId(e.target.value)}
                        placeholder="Enter your Google Client ID"
                        required
                        className="w-full bg-secondary border border-border rounded-lg p-2.5 text-text-primary focus:ring-primary focus:border-primary transition"
                    />
                </div>
                 <button
                    type="submit"
                    className="w-full bg-primary text-white font-bold py-3 px-4 rounded-lg hover:bg-red-700 disabled:bg-gray-600 transition-colors duration-200 text-lg"
                >
                    Save & Continue
                </button>
            </form>

            <div className="text-xs text-text-secondary mt-6 text-left space-y-4">
                 <p>
                    These keys are stored only in your browser's local storage and are never sent to our servers.
                </p>
                <p>
                    Need help finding these? Visit the{' '}
                    <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                        Google Cloud Console
                    </a>. You'll need to enable the "YouTube Data API v3" and create an API Key and an OAuth 2.0 Client ID for a "Web application".
                </p>
                <div className="bg-secondary/50 p-4 rounded-lg border border-border">
                    <h4 className="font-bold text-sm text-text-primary mb-2">Important Configuration</h4>
                    <p className="mb-2">
                        To prevent a <span className="font-mono text-amber-400">`redirect_uri_mismatch`</span> error, you MUST add the following URL to your <strong>Authorized JavaScript origins</strong> in your Google Cloud OAuth Client ID settings:
                    </p>
                    <div className="flex items-center gap-2 bg-background p-2 rounded-md">
                        <input 
                            type="text"
                            value={origin}
                            readOnly
                            className="bg-transparent w-full text-text-primary focus:outline-none text-sm"
                        />
                        <button onClick={handleCopy} type="button" className="text-sm bg-border hover:bg-secondary text-text-primary font-semibold py-1 px-3 rounded-md transition-colors w-20">
                           {copied ? 'Copied!' : 'Copy'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CredentialsInput;
