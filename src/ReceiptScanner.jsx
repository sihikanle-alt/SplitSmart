import React, { useState } from 'react';
import { GoogleGenAI } from '@google/genai';

export default function ReceiptScanner({ onReceiptConfirmed }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [parsedData, setParsedData] = useState(null);

  const fileToGenerativePart = async (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Data = reader.result.split(',')[1];
        resolve({
          inlineData: {
            data: base64Data,
            mimeType: file.type,
          },
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setParsedData(null);
    }
  };

  const scanReceipt = async () => {
    if (!selectedFile) return alert('Please upload a receipt image first.');

    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) return alert('Missing VITE_GEMINI_API_KEY in .env file.');

    try {
      setLoading(true);
      const ai = new GoogleGenAI({ apiKey });
      const imagePart = await fileToGenerativePart(selectedFile);

      const prompt = `
        Analyze this receipt image and extract the receipt details.
        Return raw JSON only, matching this structure without any backticks:
        {
          "merchantName": "Store Name",
          "total": 0.00,
          "tax": 0.00,
          "items": [
            { "name": "Item Description", "price": 0.00 }
          ]
        }
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: [prompt, imagePart],
      });

      const cleanedText = response.text.replace(/```json/gi, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleanedText);

      setParsedData(parsed);
    } catch (err) {
      console.error('Gemini API Error details:', err);
      alert(`API Error: ${err.message || 'Failed to parse receipt'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleItemChange = (index, field, value) => {
    const updatedItems = [...parsedData.items];
    updatedItems[index][field] = field === 'price' ? parseFloat(value) || 0 : value;
    setParsedData({ ...parsedData, items: updatedItems });
  };

  const handleConfirmSave = () => {
    onReceiptConfirmed({
      ...parsedData,
      imageUrl: previewUrl,
    });
    setParsedData(null);
    setSelectedFile(null);
    setPreviewUrl('');
  };

  return (
    <div style={styles.card}>
      <h3>Path B: AI Receipt Scanner</h3>
      <input type="file" accept="image/*" onChange={handleFileChange} style={styles.input} />

      {previewUrl && (
        <div style={styles.previewContainer}>
          <img src={previewUrl} alt="Receipt Preview" style={styles.previewImage} />
        </div>
      )}

      {!parsedData ? (
        <button onClick={scanReceipt} disabled={loading || !selectedFile} style={styles.button}>
          {loading ? 'Analyzing with Gemini...' : 'Scan Receipt'}
        </button>
      ) : (
        <div style={styles.reviewSection}>
          <h4>Review & Confirm AI Extracted Data</h4>
          
          <label style={styles.label}>Merchant Name:</label>
          <input
            type="text"
            value={parsedData.merchantName || ''}
            onChange={(e) => setParsedData({ ...parsedData, merchantName: e.target.value })}
            style={styles.fieldInput}
          />

          <label style={styles.label}>Tax Amount (₹):</label>
          <input
            type="number"
            value={parsedData.tax || 0}
            onChange={(e) => setParsedData({ ...parsedData, tax: parseFloat(e.target.value) || 0 })}
            style={styles.fieldInput}
          />

          <label style={styles.label}>Total Amount (₹):</label>
          <input
            type="number"
            value={parsedData.total || 0}
            onChange={(e) => setParsedData({ ...parsedData, total: parseFloat(e.target.value) || 0 })}
            style={styles.fieldInput}
          />

          <h5>Extracted Line Items</h5>
          {parsedData.items?.map((item, idx) => (
            <div key={idx} style={styles.itemRow}>
              <input
                type="text"
                value={item.name}
                onChange={(e) => handleItemChange(idx, 'name', e.target.value)}
                style={styles.itemInput}
              />
              <input
                type="number"
                value={item.price}
                onChange={(e) => handleItemChange(idx, 'price', e.target.value)}
                style={styles.priceInput}
              />
            </div>
          ))}

          <button onClick={handleConfirmSave} style={styles.confirmButton}>
            Confirm & Save Expense
          </button>
        </div>
      )}
    </div>
  );
}

const styles = {
  card: { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px', backgroundColor: '#fff', marginBottom: '20px' },
  input: { marginBottom: '15px' },
  previewContainer: { margin: '15px 0', textAlign: 'center' },
  previewImage: { maxHeight: '200px', maxWidth: '100%', borderRadius: '6px' },
  button: { backgroundColor: '#4f46e5', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' },
  reviewSection: { marginTop: '15px', textAlign: 'left', backgroundColor: '#f8fafc', padding: '15px', borderRadius: '6px' },
  label: { display: 'block', fontSize: '12px', fontWeight: 'bold', marginTop: '8px' },
  fieldInput: { width: '100%', padding: '6px', marginTop: '2px', borderRadius: '4px', border: '1px solid #cbd5e1', boxSizing: 'border-box' },
  itemRow: { display: 'flex', gap: '8px', marginBottom: '6px' },
  itemInput: { flex: 2, padding: '6px', borderRadius: '4px', border: '1px solid #cbd5e1' },
  priceInput: { flex: 1, padding: '6px', borderRadius: '4px', border: '1px solid #cbd5e1' },
  confirmButton: { backgroundColor: '#10b981', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', marginTop: '15px', width: '100%' },
};