import { useState, useEffect } from 'react';
import { Wand2, X, Loader, Plus, Trash2, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Card, Badge } from '../components/UI';
import { parseMealPlan, parseSupplements } from '../utils/planParser';

const GROCERY_CATEGORIES = ['Protein','Carbs','Veg','Dairy','Fats','Fruits','Spices'];

export default function NutritionScreen() {
  const { user, updateUser, showToast } = useApp();
  const [view, setView] = useState('meals');
  const [mealPlan, setMealPlan] = useState(user.currentMealPlan || null);
  const [aiLoading, setAiLoading] = useState(false);
  const [pendingMealPlan, setPendingMealPlan] = useState(null);
  const [aiSheet, setAiSheet] = useState(false);
  const [suppSheet, setSuppSheet] = useState(false);
  const [suppData, setSuppData] = useState(user.supplements || null);
  const [suppLoading, setSuppLoading] = useState(false);
  const [weeklyGroceries, setWeeklyGroceries] = useState(user.weeklyGroceries || user.groceries || '');
  const [newGrocery, setNewGrocery] = useState('');
  const [groceryList, setGroceryList] = useState(user.groceryList || { have: [], need: [] });
  const [expandedMeal, setExpandedMeal] = useState(null);
  const [aiChatMsg, setAiChatMsg] = useState('');
  const [aiChatHistory, setAiChatHistory] = useState(user.nutritionChat || []);
  const [chatLoading, setChatLoading] = useState(false);

  // Auto-generate meal plan if none exists
  useEffect(() => {
    if (!mealPlan && user.onboarded && user.name) {
      generateMealPlan(false);
    }
  }, [user.name]);

  const callAI = async (type, extra = {}) => {
    let res;
    try {
      res = await fetch('/api/ai-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, user: { ...user, groceryList }, weeklyGroceries, conversationHistory: aiChatHistory, ...extra }),
      });
    } catch (networkErr) {
      throw new Error('Network error — check your internet connection');
    }
    const data = await res.json();
    // Surface API-level errors clearly
    if (!res.ok || data.error) {
      throw new Error(data.error || ('API error ' + res.status));
    }
    return data;
  };

  const generateMealPlan = async (showSheet = true) => {
    if (showSheet) setAiSheet(true);
    setAiLoading(true);
    const attemptMealGen = async (attempt = 1) => {
      const seed = Math.floor(Math.random() * 99999);
      const hour = new Date().getHours();
      const timeOfDay = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
      const varieties = [
        'Focus on legumes and plant protein',
        'High-carb energy day',
        'Anti-inflammatory foods',
        'No ugali or rice as main carb — use different starch',
        'Budget-friendly under KSh 300 per day',
        'High protein — at least 40g per meal',
        'More vegetables and fibre',
        'East African variety — matoke, arrowroots, or cassava',
        'Fermented or probiotic foods',
        'Meal prep friendly batch cooking',
      ];
      const variety = varieties[seed % varieties.length];
      const uniqueRequest = 'Seed ' + seed + '. ' + timeOfDay + ' generation. Theme: ' + variety + '. Completely different from standard ugali-chicken plan.';
      const data = await callAI('generate_meal', { request: uniqueRequest });

      // Check for valid meal data
      const plan = parseMealPlan(data.response);
      if ((!plan.meals || plan.meals.length === 0) && attempt < 3) {
        // Retry up to 3 times
        showToast('Retrying... (' + attempt + '/3)');
        return await attemptMealGen(attempt + 1);
      }
      return plan;
    };

    try {
      const plan = await attemptMealGen();
      setMealPlan(plan);
      if (plan.shoppingList) setGroceryList(plan.shoppingList);
      updateUser({ currentMealPlan: plan, groceryList: plan.shoppingList, lastMealPlanDate: new Date().toISOString() });
      if (plan.meals?.length > 0) {
        showToast('Meal plan ready! 🥗');
      } else {
        showToast('Plan generated — AI was busy, try regenerating for full detail', 'error');
      }
    } catch (e) { showToast(e.message || 'Could not generate meal plan. Try again.', 'error'); }
    setAiLoading(false);
  };

  const generateSupplements = async (attempt = 1) => {
    setSuppLoading(true);
    try {
      const data = await callAI('supplements');
      const supps = parseSupplements(data.response);
      // Retry if empty
      if ((!supps.supplements || supps.supplements.length === 0) && attempt < 3) {
        setSuppLoading(false);
        showToast('Retrying supplements... (' + attempt + '/3)');
        return generateSupplements(attempt + 1);
      }
      setSuppData(supps);
      updateUser({ supplements: supps });
    } catch { showToast('Could not generate supplements.', 'error'); }
    setSuppLoading(false);
  };

  const getGrocerySuggestions = async () => {
    setAiLoading(true);
    try {
      const data = await callAI('grocery_suggest');
      let suggestions = null;
      try {
        const clean = data.response.replace(/^```json\s*/i,'').replace(/^```\s*/i,'').replace(/```\s*$/i,'').trim();
        suggestions = JSON.parse(clean);
      } catch { suggestions = { rawText: data.response }; }
      if (suggestions?.suggestions) {
        showToast(`${suggestions.suggestions.length} smart additions found!`);
        // Show in a simple way
        setAiChatHistory(h => [...h,
          { role: 'user', text: 'Suggest smart grocery additions' },
          { role: 'ai', text: suggestions.rawText || suggestions.suggestions.map(s => `• ${s.item} (KSh ${s.price}) — ${s.reason}`).join('\n') }
        ]);
        setView('chat');
      }
    } catch (e) { showToast(e.message || 'Could not get suggestions. Try again.', 'error'); }
    setAiLoading(false);
  };

  const addGroceryItem = (item, toHave = true) => {
    if (!item.trim()) return;
    const updated = {
      ...groceryList,
      have: toHave ? [...(groceryList.have || []), item.trim()] : groceryList.have,
      need: !toHave ? [...(groceryList.need || []), { item: item.trim(), price: '?', category: 'Other', optional: false }] : groceryList.need,
    };
    setGroceryList(updated);
    updateUser({ groceryList: updated });
    setNewGrocery('');
  };

  const removeGroceryItem = (type, index) => {
    const updated = { ...groceryList, [type]: groceryList[type].filter((_, i) => i !== index) };
    setGroceryList(updated);
    updateUser({ groceryList: updated });
  };

  const moveToHave = (index) => {
    const item = groceryList.need[index];
    const updated = {
      ...groceryList,
      have: [...(groceryList.have || []), typeof item === 'string' ? item : item.item],
      need: groceryList.need.filter((_, i) => i !== index),
    };
    setGroceryList(updated);
    updateUser({ groceryList: updated });
    showToast('Moved to pantry ✅');
  };

  const saveWeeklyGroceries = () => {
    updateUser({ weeklyGroceries, groceries: weeklyGroceries });
    showToast('Pantry updated! Regenerate your meal plan to apply changes.');
  };

  const sendNutritionChat = async () => {
    if (!aiChatMsg.trim()) return;
    const msg = aiChatMsg.trim();
    setAiChatMsg('');
    const newHistory = [...aiChatHistory, { role: 'user', text: msg }];
    setAiChatHistory(newHistory);
    setChatLoading(true);
    try {
      const data = await callAI('general', { request: msg, conversationHistory: newHistory });
      const reply = { role: 'ai', text: data.response || 'No response.' };
      const updated = [...newHistory, reply];
      setAiChatHistory(updated);
      updateUser({ nutritionChat: updated });

      // If AI offers to update meal plan
      if (data.meta?.offersMealChange) {
        setAiChatHistory(h => [...h, {
          role: 'system',
          text: '🔄 Regenerate meal plan based on this conversation?',
          action: 'regenerate_meal',
        }]);
      }
    } catch { setAiChatHistory(h => [...h, { role: 'ai', text: 'Connection error.' }]); }
    setChatLoading(false);
  };

  const totalWeekly = (groceryList.need || []).reduce((a, i) => a + (typeof i === 'object' ? (parseInt(i.price) || 0) : 0), 0);

  return (
    <div style={{ paddingBottom: 'calc(var(--nav-h) + 16px)', minHeight: '100dvh' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 20px 4px' }}>
        <div>
          <p style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1 }}>NUTRITION</p>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32, letterSpacing: 1 }}>Meal Plan</h1>
        </div>
        <button onClick={() => generateMealPlan(true)} style={{ background: 'var(--accent)', color: '#000', border: 'none', padding: '8px 14px', borderRadius: 50, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={14} /> Regenerate
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', margin: '10px 20px', background: 'var(--bg3)', borderRadius: 12, padding: 3 }}>
        {[{ id:'meals',label:'🍽 Meals'},{id:'grocery',label:'🛒 Grocery'},{id:'supplements',label:'💊 Supps'},{id:'chat',label:'💬 AI Chat'}].map(v => (
          <button key={v.id} onClick={() => { setView(v.id); if(v.id==='supplements' && !suppData) generateSupplements(); }} style={{ flex:1, padding:'8px 2px', borderRadius:9, border:'none', cursor:'pointer', background: view===v.id ?'var(--bg5)':'transparent', color:view===v.id?'var(--text)':'var(--text3)', fontSize:11, fontWeight:view===v.id?700:400, fontFamily:'var(--font)' }}>{v.label}</button>
        ))}
      </div>

      <div style={{ overflowY: 'auto', padding: '0 20px' }}>

        {/* MEALS TAB */}
        {view === 'meals' && (
          <>
            {aiLoading && !mealPlan ? (
              <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:14, padding:'40px 0' }}>
                <Loader size={36} color="var(--accent)" style={{ animation:'spin 1s linear infinite' }} />
                <p style={{ color:'var(--text2)', fontSize:14 }}>Generating your personalized meal plan...</p>
                <p style={{ color:'var(--text3)', fontSize:12 }}>Based on your goals, budget & available foods</p>
              </div>
            ) : mealPlan ? (
              <>
                {/* Macro Summary */}
                <div style={{ background:'var(--bg3)', borderRadius:18, padding:'14px', border:'1px solid var(--border)', marginBottom:14 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
                    <p style={{ fontSize:13, fontWeight:700 }}>{mealPlan.weekTheme || 'This Week'}</p>
                    <Badge color="accent">{mealPlan.totalCalories} kcal</Badge>
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8 }}>
                    {[{l:'Protein',v:`${mealPlan.macros?.protein||0}g`,c:'var(--blue)'},{l:'Carbs',v:`${mealPlan.macros?.carbs||0}g`,c:'var(--green)'},{l:'Fat',v:`${mealPlan.macros?.fat||0}g`,c:'var(--accent2)'}].map(s=>(
                      <div key={s.l} style={{ textAlign:'center', background:'var(--bg4)', borderRadius:10, padding:'8px 4px' }}>
                        <p style={{ fontFamily:'var(--font-display)', fontSize:20, color:s.c }}>{s.v}</p>
                        <p style={{ fontSize:10, color:'var(--text3)' }}>{s.l}</p>
                      </div>
                    ))}
                  </div>
                  {mealPlan.coachNote && <p style={{ fontSize:12, color:'var(--accent)', marginTop:10, fontStyle:'italic', lineHeight:1.6 }}>🤖 {mealPlan.coachNote}</p>}
                </div>

                {/* Meals */}
                {(mealPlan.meals || []).map((meal, i) => (
                  <div key={meal.meal} style={{ background:'var(--bg3)', borderRadius:16, padding:'14px 16px', marginBottom:10, border:'1px solid var(--border)' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', cursor:'pointer' }} onClick={() => setExpandedMeal(expandedMeal===i ? null : i)}>
                      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                        <span style={{ fontSize:22 }}>{meal.emoji}</span>
                        <div>
                          <p style={{ fontWeight:600, fontSize:15 }}>{meal.meal}</p>
                          <p style={{ fontSize:11, color:'var(--text2)' }}>{meal.time} · {meal.prepTime}</p>
                        </div>
                      </div>
                      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                        <Badge color="accent">{meal.calories} kcal</Badge>
                        {expandedMeal===i ? <ChevronUp size={16} color="var(--text3)"/> : <ChevronDown size={16} color="var(--text3)"/>}
                      </div>
                    </div>
                    {expandedMeal===i && (
                      <div style={{ marginTop:12, paddingTop:12, borderTop:'1px solid var(--border)' }}>
                        {(meal.foods || []).map(food => (
                          <div key={food.name} style={{ display:'flex', justifyContent:'space-between', padding:'7px 0', borderBottom:'1px solid var(--border)' }}>
                            <div><p style={{ fontSize:14 }}>{food.name}</p><p style={{ fontSize:11, color:'var(--text3)' }}>{food.portion}</p></div>
                            <div style={{ textAlign:'right', display:'flex', gap:8, alignItems:'center' }}>
                              <span style={{ fontSize:11, color:'var(--blue)' }}>{food.protein}g P</span>
                              <span style={{ fontSize:11, color:'var(--green)' }}>{food.carbs}g C</span>
                              <span style={{ fontSize:11, color:'var(--accent2)' }}>{food.fat}g F</span>
                            </div>
                          </div>
                        ))}
                        {meal.tip && <p style={{ fontSize:12, color:'var(--accent)', marginTop:8, fontStyle:'italic' }}>💡 {meal.tip}</p>}
                        {/* Alternative meal */}
                        {(mealPlan.alternativeMeals || []).filter(a => a.replaces === meal.meal).map(alt => (
                          <div key={alt.name} style={{ marginTop:10, background:'var(--bg4)', borderRadius:10, padding:'8px 12px' }}>
                            <p style={{ fontSize:11, fontWeight:700, color:'var(--text3)', marginBottom:4 }}>QUICK ALTERNATIVE</p>
                            <p style={{ fontSize:13, color:'var(--text2)' }}>{alt.name} · {alt.calories} kcal</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {mealPlan.rawText && (
                  <div style={{ background:'var(--bg3)', borderRadius:16, padding:'16px', marginBottom:12, border:'1px solid var(--border)' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:10 }}>
                      <span style={{ fontSize:18 }}>🤖</span>
                      <p style={{ fontSize:13, fontWeight:700, color:'var(--accent)' }}>Your AI Meal Plan</p>
                    </div>
                    <div style={{ fontSize:14, lineHeight:1.85, whiteSpace:'pre-wrap', color:'var(--text2)' }}>{mealPlan.rawText}</div>
                    <button onClick={() => generateMealPlan(true)} style={{ marginTop:14, width:'100%', background:'var(--accent)', color:'#000', border:'none', padding:'12px', borderRadius:50, fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)' }}>
                      Regenerate as Structured Plan
                    </button>
                  </div>
                )}

                {/* Hydration + Meal Prep */}
                {mealPlan.hydration && (
                  <div style={{ background:'var(--blue-dim)', border:'1px solid rgba(77,166,255,.2)', borderRadius:14, padding:'10px 14px', marginBottom:10 }}>
                    <p style={{ fontSize:13, color:'var(--blue)' }}>💧 {mealPlan.hydration}</p>
                  </div>
                )}
                {mealPlan.mealPrepSunday?.length > 0 && (
                  <div style={{ background:'var(--bg3)', borderRadius:14, padding:'12px 16px', marginBottom:14, border:'1px solid var(--border)' }}>
                    <p style={{ fontSize:12, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:1, marginBottom:8 }}>Sunday Meal Prep</p>
                    {mealPlan.mealPrepSunday.map((s,i) => <p key={i} style={{ fontSize:13, color:'var(--text2)', marginBottom:4 }}>• {s}</p>)}
                  </div>
                )}
              </>
            ) : (
              <div style={{ textAlign:'center', padding:'40px 0' }}>
                <p style={{ fontSize:36, marginBottom:12 }}>🥗</p>
                <p style={{ fontWeight:700, fontSize:16, marginBottom:8 }}>No Meal Plan Yet</p>
                <button onClick={() => generateMealPlan(true)} style={{ background:'var(--accent)', color:'#000', border:'none', padding:'13px 28px', borderRadius:50, fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)' }}>Generate My Plan</button>
              </div>
            )}
          </>
        )}

        {/* GROCERY TAB */}
        {view === 'grocery' && (
          <>
            {/* Update pantry */}
            <div style={{ background:'var(--bg3)', borderRadius:16, padding:'14px', border:'1px solid var(--border)', marginBottom:14 }}>
              <p style={{ fontSize:13, fontWeight:700, marginBottom:8 }}>📦 Your Pantry</p>
              <p style={{ fontSize:12, color:'var(--text2)', marginBottom:10 }}>What you usually have at home — meal plans will prioritize these</p>
              <textarea value={weeklyGroceries} onChange={e => setWeeklyGroceries(e.target.value)}
                placeholder="Rice, Eggs, Sukuma Wiki, Oats, Bananas, Cooking Oil..."
                style={{ width:'100%', background:'var(--bg4)', border:'1.5px solid var(--border)', color:'var(--text)', padding:'10px 14px', borderRadius:12, fontFamily:'var(--font)', fontSize:13, outline:'none', resize:'none', minHeight:70, marginBottom:8 }} />
              <div style={{ display:'flex', gap:8 }}>
                <button onClick={saveWeeklyGroceries} style={{ flex:1, background:'var(--accent)', color:'#000', border:'none', padding:'10px', borderRadius:50, fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)' }}>Save Pantry</button>
                <button onClick={getGrocerySuggestions} disabled={aiLoading} style={{ flex:1, background:'var(--bg4)', color:'var(--text2)', border:'1px solid var(--border)', padding:'10px', borderRadius:50, fontSize:13, fontWeight:600, cursor:'pointer', fontFamily:'var(--font)', display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
                  {aiLoading ? <Loader size={14} style={{ animation:'spin 1s linear infinite' }}/> : <Wand2 size={14}/>} AI Suggest
                </button>
              </div>
            </div>

            {/* Add grocery */}
            <div style={{ display:'flex', gap:8, marginBottom:14 }}>
              <input value={newGrocery} onChange={e => setNewGrocery(e.target.value)} onKeyDown={e => e.key==='Enter' && addGroceryItem(newGrocery, true)}
                placeholder="Add an item..." style={{ flex:1, background:'var(--bg3)', border:'1.5px solid var(--border)', color:'var(--text)', padding:'10px 14px', borderRadius:50, fontFamily:'var(--font)', fontSize:13, outline:'none' }} />
              <button onClick={() => addGroceryItem(newGrocery, true)} style={{ background:'var(--green)', color:'#000', border:'none', width:40, height:40, borderRadius:'50%', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}><Plus size={18}/></button>
              <button onClick={() => addGroceryItem(newGrocery, false)} style={{ background:'var(--accent2)', color:'#fff', border:'none', width:40, height:40, borderRadius:'50%', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, fontFamily:'var(--font)' }}>Buy</button>
            </div>

            {/* Have */}
            <div style={{ background:'var(--green-dim)', border:'1px solid rgba(61,220,132,.3)', borderRadius:14, padding:'12px 16px', marginBottom:14 }}>
              <p style={{ color:'var(--green)', fontWeight:700, fontSize:13, marginBottom:8 }}>✓ In Your Kitchen ({(groceryList.have||[]).length})</p>
              <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                {(groceryList.have||[]).map((item, i) => (
                  <div key={i} style={{ background:'var(--bg3)', border:'1px solid rgba(61,220,132,.2)', borderRadius:50, padding:'4px 10px', fontSize:12, display:'flex', alignItems:'center', gap:5 }}>
                    {item}
                    <button onClick={() => removeGroceryItem('have', i)} style={{ background:'none', border:'none', color:'var(--text3)', cursor:'pointer', padding:0, display:'flex', alignItems:'center' }}><X size={11}/></button>
                  </div>
                ))}
                {!(groceryList.have||[]).length && <p style={{ fontSize:12, color:'var(--text3)' }}>Nothing added yet — type above and press Enter</p>}
              </div>
            </div>

            {/* Need to buy */}
            <p style={{ fontSize:12, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:1, marginBottom:10 }}>Need To Buy</p>
            <div style={{ background:'var(--bg3)', borderRadius:16, padding:'0 16px', border:'1px solid var(--border)', marginBottom:14 }}>
              {(groceryList.need||[]).length === 0 && (
                <p style={{ fontSize:13, color:'var(--text3)', padding:'16px 0', textAlign:'center' }}>Generate a meal plan to get a shopping list</p>
              )}
              {(groceryList.need||[]).map((item, i) => {
                const name = typeof item === 'string' ? item : item.item;
                const price = typeof item === 'object' ? item.price : '?';
                const cat = typeof item === 'object' ? item.category : '';
                return (
                  <div key={i} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 0', borderBottom: i < (groceryList.need||[]).length-1 ? '1px solid var(--border)' : 'none' }}>
                    <div>
                      <p style={{ fontSize:14 }}>{name}</p>
                      {cat && <span style={{ fontSize:10, background:'var(--bg4)', color:'var(--text3)', padding:'2px 7px', borderRadius:50 }}>{cat}</span>}
                    </div>
                    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                      {price !== '?' && <span style={{ fontSize:13, fontWeight:600, color:'var(--accent)' }}>KSh {price}</span>}
                      <button onClick={() => moveToHave(i)} style={{ background:'var(--green-dim)', border:'none', color:'var(--green)', width:28, height:28, borderRadius:'50%', cursor:'pointer', fontSize:14, display:'flex', alignItems:'center', justifyContent:'center' }}>✓</button>
                      <button onClick={() => removeGroceryItem('need', i)} style={{ background:'none', border:'none', color:'var(--text3)', cursor:'pointer', display:'flex', alignItems:'center' }}><Trash2 size={14}/></button>
                    </div>
                  </div>
                );
              })}
            </div>

            {totalWeekly > 0 && (
              <div style={{ background:'var(--bg3)', borderRadius:16, padding:'14px 16px', border:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
                <div><p style={{ fontWeight:700, fontSize:15 }}>Est. Weekly Cost</p><p style={{ fontSize:12, color:'var(--text2)', marginTop:2 }}>Nairobi market prices</p></div>
                <div style={{ textAlign:'right' }}><p style={{ fontFamily:'var(--font-display)', fontSize:24, color:'var(--accent)' }}>KSh {totalWeekly}</p><p style={{ fontSize:11, color:'var(--text2)' }}>~KSh {totalWeekly*4}/mo</p></div>
              </div>
            )}
            {(groceryList.budgetTip || mealPlan?.shoppingList?.budgetTip) && (
              <div style={{ background:'var(--accent-dim)', borderRadius:12, padding:'10px 14px', marginBottom:14 }}>
                <p style={{ fontSize:12, color:'var(--accent)' }}>💡 {groceryList.budgetTip || mealPlan?.shoppingList?.budgetTip}</p>
              </div>
            )}
          </>
        )}

        {/* SUPPLEMENTS TAB */}
        {view === 'supplements' && (
          <div>
            {suppLoading ? (
              <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:14, padding:'40px 0' }}>
                <Loader size={36} color="var(--accent)" style={{ animation:'spin 1s linear infinite' }}/>
                <p style={{ color:'var(--text2)', fontSize:14, fontWeight:600 }}>Generating your complete supplement plan...</p>
                <p style={{ color:'var(--text3)', fontSize:12, textAlign:'center' }}>Personalised for your goals, diet and budget</p>
                <div style={{ display:'flex', flexWrap:'wrap', gap:8, justifyContent:'center', marginTop:4 }}>
                  {['Protein','Creatine','Vitamins','Recovery','Performance'].map(l=>(
                    <span key={l} style={{ fontSize:11, color:'var(--accent)', background:'var(--accent-dim)', padding:'4px 12px', borderRadius:50 }}>{l}</span>
                  ))}
                </div>
              </div>
            ) : suppData ? (
              <>
                {suppData.rawText ? (
                  <div style={{ background:'var(--bg3)', borderRadius:14, padding:'14px 16px', fontSize:14, lineHeight:1.85, whiteSpace:'pre-wrap', color:'var(--text)', marginBottom:12 }}>{suppData.rawText}</div>
                ) : (
                  <>
                    {/* Essential stack highlight */}
                    {suppData.essentialStack?.length > 0 && (
                      <div style={{ background:'var(--accent-dim)', border:'1px solid rgba(212,255,63,.3)', borderRadius:14, padding:'12px 16px', marginBottom:14 }}>
                        <p style={{ fontSize:12, fontWeight:700, color:'var(--accent)', marginBottom:6 }}>⭐ YOUR ESSENTIAL STACK</p>
                        <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                          {suppData.essentialStack.map(s=>(
                            <span key={s} style={{ background:'var(--accent)', color:'#000', fontSize:12, fontWeight:700, padding:'4px 12px', borderRadius:50 }}>{s}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* All supplements */}
                    {(suppData.supplements||[]).map((s,i) => {
                      const priorityColors = { Essential:'var(--accent)', High:'var(--green)', Medium:'var(--blue)', Low:'var(--text3)', Optional:'var(--text3)' };
                      const pc = priorityColors[s.priority] || 'var(--text3)';
                      return (
                        <div key={s.name+i} style={{ background:'var(--bg3)', borderRadius:16, padding:'14px 16px', marginBottom:10, border:`1px solid var(--border)`, borderLeft:`3px solid ${pc}` }}>
                          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
                            <div>
                              <p style={{ fontWeight:700, fontSize:15 }}>{s.name}</p>
                              {s.category && <p style={{ fontSize:11, color:'var(--text3)', marginTop:1 }}>{s.category}</p>}
                            </div>
                            <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:4 }}>
                              <span style={{ fontSize:11, fontWeight:700, color:pc, background:`${pc}18`, padding:'3px 8px', borderRadius:50 }}>{s.priority}</span>
                              {s.rating && <div style={{ display:'flex', gap:1 }}>{[1,2,3,4,5].map(n=><span key={n} style={{ fontSize:10, color: n<=s.rating ? '#ffb830' : 'var(--bg5)' }}>★</span>)}</div>}
                            </div>
                          </div>
                          <p style={{ fontSize:13, color:'var(--text2)', marginBottom:10, lineHeight:1.65 }}>{s.why}</p>
                          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6, marginBottom:8 }}>
                            {[
                              {l:'Dose',v:s.dose},{l:'When to take',v:s.timing},
                              {l:'Monthly cost',v:s.monthlyKsh?`KSh ${s.monthlyKsh}`:null},
                              {l:'Buy in Nairobi',v:s.whereNairobi},
                            ].filter(x=>x.v).map(x=>(
                              <div key={x.l} style={{ background:'var(--bg4)', borderRadius:8, padding:'7px 10px' }}>
                                <p style={{ fontSize:10, color:'var(--text3)', marginBottom:2 }}>{x.l}</p>
                                <p style={{ fontSize:12, color:'var(--text)', lineHeight:1.4 }}>{x.v}</p>
                              </div>
                            ))}
                          </div>
                          {s.naturalAlternative && (
                            <div style={{ background:'var(--green-dim)', borderRadius:8, padding:'7px 10px' }}>
                              <p style={{ fontSize:12, color:'var(--green)', lineHeight:1.5 }}>🌿 Natural alternative: {s.naturalAlternative}</p>
                            </div>
                          )}
                          {s.sideEffects && s.sideEffects !== 'None' && (
                            <p style={{ fontSize:11, color:'var(--amber)', marginTop:6 }}>⚠️ {s.sideEffects}</p>
                          )}
                        </div>
                      );
                    })}

                    {/* Avoid list */}
                    {suppData.avoidList?.length > 0 && (
                      <div style={{ background:'var(--red-dim)', border:'1px solid rgba(255,85,85,.2)', borderRadius:14, padding:'12px 16px', marginBottom:12 }}>
                        <p style={{ fontSize:12, fontWeight:700, color:'var(--red)', marginBottom:8 }}>❌ AVOID THESE</p>
                        {suppData.avoidList.map(a=>(
                          <div key={a.name} style={{ padding:'6px 0', borderBottom:'1px solid rgba(255,85,85,.1)' }}>
                            <p style={{ fontSize:13, fontWeight:600 }}>{a.name}</p>
                            <p style={{ fontSize:12, color:'var(--text2)' }}>{a.reason}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Budget stack */}
                    {suppData.budgetStack?.length > 0 && (
                      <div style={{ background:'var(--bg3)', borderRadius:14, padding:'12px 16px', marginBottom:12, border:'1px solid var(--border)' }}>
                        <p style={{ fontSize:12, fontWeight:700, color:'var(--text3)', marginBottom:8 }}>💸 TIGHT BUDGET? START HERE</p>
                        {suppData.budgetStack.map((s,i)=><p key={i} style={{ fontSize:13, color:'var(--text2)', marginBottom:4 }}>• {s}</p>)}
                      </div>
                    )}

                    {/* Timeline */}
                    {suppData.timeline && (
                      <div style={{ background:'var(--blue-dim)', border:'1px solid rgba(77,166,255,.2)', borderRadius:14, padding:'12px 16px', marginBottom:12 }}>
                        <p style={{ fontSize:12, fontWeight:700, color:'var(--blue)', marginBottom:6 }}>⏱ WHEN TO EXPECT RESULTS</p>
                        <p style={{ fontSize:13, color:'var(--text2)', lineHeight:1.7 }}>{suppData.timeline}</p>
                      </div>
                    )}

                    {suppData.coachNote && (
                      <div style={{ background:'var(--accent-dim)', borderRadius:14, padding:'12px 16px', marginBottom:12 }}>
                        <p style={{ fontSize:13, color:'var(--accent)', lineHeight:1.7 }}>🤖 {suppData.coachNote}</p>
                      </div>
                    )}

                    {suppData.totalMonthly && (
                      <div style={{ display:'flex', justifyContent:'space-between', background:'var(--bg3)', borderRadius:14, padding:'12px 16px', border:'1px solid var(--border)', marginBottom:14 }}>
                        <p style={{ fontSize:14, fontWeight:600 }}>Total Monthly Cost</p>
                        <p style={{ fontFamily:'var(--font-display)', fontSize:20, color:'var(--accent)' }}>KSh {suppData.totalMonthly}</p>
                      </div>
                    )}
                  </>
                )}
                <button onClick={() => { setSuppData(null); generateSupplements(); }} style={{ width:'100%', background:'transparent', color:'var(--text2)', border:'1px solid var(--border)', padding:'11px', borderRadius:50, fontSize:13, cursor:'pointer', fontFamily:'var(--font)' }}>Regenerate Full Plan</button>
              </>
            ) : (
              <div style={{ textAlign:'center', padding:'20px 0' }}>
                <p style={{ fontSize:36, marginBottom:12 }}>💊</p>
                <p style={{ fontWeight:700, fontSize:16, marginBottom:6 }}>Complete Supplement Plan</p>
                <p style={{ color:'var(--text2)', fontSize:13, marginBottom:20, lineHeight:1.6 }}>AI generates a full personalized supplement stack covering protein, performance, recovery, vitamins and more — tailored to your goals and budget.</p>
                <button onClick={generateSupplements} style={{ background:'var(--accent)', color:'#000', border:'none', padding:'14px 28px', borderRadius:50, fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)' }}>Generate My Supplement Plan</button>
              </div>
            )}
          </div>
        )}

        {/* AI CHAT TAB */}
        {view === 'chat' && (
          <div>
            <p style={{ fontSize:12, color:'var(--text2)', marginBottom:12, lineHeight:1.6 }}>Ask me anything about nutrition. I can update your meal plan or grocery list based on our conversation.</p>
            {/* Chat history */}
            <div style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:14, minHeight:100 }}>
              {aiChatHistory.length === 0 && (
                <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                  {["What should I eat before training?","I don't like chicken, what can I replace it with?","I'm on a tight budget this week","Make my meal plan vegetarian"].map(q=>(
                    <button key={q} onClick={() => setAiChatMsg(q)} style={{ background:'var(--bg3)', border:'1px solid var(--border)', color:'var(--text2)', padding:'7px 12px', borderRadius:50, fontSize:12, cursor:'pointer', fontFamily:'var(--font)' }}>{q}</button>
                  ))}
                </div>
              )}
              {aiChatHistory.map((m, i) => (
                m.role === 'system' ? (
                  <div key={i} style={{ background:'var(--accent-dim)', border:'1px solid rgba(212,255,63,.2)', borderRadius:12, padding:'10px 14px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <p style={{ fontSize:13, color:'var(--accent)' }}>{m.text}</p>
                    <button onClick={() => generateMealPlan(false)} style={{ background:'var(--accent)', color:'#000', border:'none', padding:'6px 14px', borderRadius:50, fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)', whiteSpace:'nowrap' }}>Yes, Update</button>
                  </div>
                ) : (
                  <div key={i} style={{ display:'flex', justifyContent: m.role==='user'?'flex-end':'flex-start' }}>
                    <div style={{ maxWidth:'84%', background: m.role==='user'?'var(--accent)':'var(--bg3)', color: m.role==='user'?'#000':'var(--text)', padding:'10px 14px', borderRadius: m.role==='user'?'16px 16px 4px 16px':'16px 16px 16px 4px', fontSize:13, lineHeight:1.7, whiteSpace:'pre-wrap' }}>
                      {m.text}
                    </div>
                  </div>
                )
              ))}
              {chatLoading && (
                <div style={{ display:'flex', gap:5, padding:'10px 14px', background:'var(--bg3)', borderRadius:'16px 16px 16px 4px', width:'fit-content' }}>
                  {[0,1,2].map(i=><div key={i} style={{ width:7, height:7, borderRadius:'50%', background:'var(--accent)', animation:'bounce .8s infinite', animationDelay:`${i*.2}s` }}/>)}
                </div>
              )}
            </div>
            <div style={{ display:'flex', gap:8, position:'sticky', bottom:0, background:'var(--bg)', paddingBottom:8 }}>
              <input value={aiChatMsg} onChange={e=>setAiChatMsg(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendNutritionChat()}
                placeholder="Ask about your nutrition..."
                style={{ flex:1, background:'var(--bg3)', border:'1.5px solid var(--border)', color:'var(--text)', padding:'11px 14px', borderRadius:50, fontFamily:'var(--font)', fontSize:13, outline:'none' }}/>
              <button onClick={sendNutritionChat} disabled={chatLoading||!aiChatMsg.trim()} style={{ width:42, height:42, borderRadius:'50%', background:'var(--accent)', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', opacity:(!aiChatMsg.trim()||chatLoading)?0.5:1, flexShrink:0 }}>
                ↑
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Regenerate sheet */}
      {aiSheet && (
        <div onClick={e=>{if(e.target===e.currentTarget)setAiSheet(false)}} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.85)', zIndex:400, display:'flex', alignItems:'flex-end' }}>
          <div style={{ background:'var(--bg2)', borderRadius:'24px 24px 0 0', width:'100%', maxHeight:'70dvh', overflow:'hidden', display:'flex', flexDirection:'column', border:'1px solid var(--border)' }}>
            <div style={{ padding:'14px 20px', borderBottom:'1px solid var(--border)', flexShrink:0, display:'flex', justifyContent:'space-between' }}>
              <h2 style={{ fontFamily:'var(--font-display)', fontSize:22, letterSpacing:1 }}>Generate Meal Plan</h2>
              <button onClick={()=>setAiSheet(false)} style={{ background:'var(--bg4)', border:'none', color:'var(--text)', width:32, height:32, borderRadius:'50%', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}><X size={16}/></button>
            </div>
            <div style={{ overflowY:'auto', padding:'16px 20px 32px' }}>
              <p style={{ color:'var(--text2)', fontSize:13, marginBottom:12 }}>What groceries do you have available this week?</p>
              <textarea value={weeklyGroceries} onChange={e=>setWeeklyGroceries(e.target.value)}
                placeholder="Rice, Eggs, Chicken, Sukuma Wiki, Oats..."
                style={{ width:'100%', background:'var(--bg3)', border:'1.5px solid var(--border)', color:'var(--text)', padding:'12px 14px', borderRadius:12, fontFamily:'var(--font)', fontSize:14, outline:'none', resize:'none', minHeight:80, marginBottom:12 }}/>
              <div style={{ background:'var(--accent-dim)', border:'1px solid rgba(212,255,63,.2)', borderRadius:12, padding:'10px 14px', marginBottom:14 }}>
                <p style={{ fontSize:12, color:'var(--accent)' }}>🤖 AI will use your goals ({user.goals?.join(', ')||'general'}), budget ({user.budget||'moderate'}), and diet ({user.diet?.join(', ')||'standard'}) to personalize every meal.</p>
              </div>
              {aiLoading ? (
                <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:12, padding:'20px 0' }}>
                  <Loader size={32} color="var(--accent)" style={{ animation:'spin 1s linear infinite' }}/>
                  <p style={{ color:'var(--text2)', fontSize:14 }}>Crafting your personalized meal plan...</p>
                </div>
              ) : (
                <button onClick={()=>generateMealPlan(false)} style={{ width:'100%', background:'var(--accent)', color:'#000', border:'none', padding:'14px', borderRadius:50, fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
                  <Wand2 size={16}/> Generate My Meal Plan
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}} @keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
    </div>
  );
}
