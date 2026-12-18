import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { blogQualityIssue, tidyBlogContent, refreshStaleYears, clampMetaDescription } from '@/lib/blog-quality';
const mocks = vi.hoisted(() => ({ session:vi.fn(), ai:vi.fn(), studio:vi.fn(), affordable:vi.fn(), charge:vi.fn(), gate:vi.fn(), scrape:vi.fn(), deliver:vi.fn(), user:vi.fn(), post:vi.fn(), posts:vi.fn(), create:vi.fn(), update:vi.fn(), campaign:vi.fn(), campaigns:vi.fn(), company:vi.fn(), commit:vi.fn(), rollback:vi.fn() }));
vi.mock('@/lib/auth',()=>({getServerSession:mocks.session}));
vi.mock('@/lib/ai-provider',()=>({generateAIText:mocks.ai,analyzeMedia:vi.fn()}));
vi.mock('@/lib/content-studio',()=>({generateStudioCaptions:mocks.studio}));
vi.mock('@/lib/tool-charge',()=>({assertToolCredits:mocks.affordable,chargeToolRun:mocks.charge,toolCreditCost:()=>2}));
vi.mock('@/lib/usage/gate',()=>({beginAction:mocks.gate,gateFailResponse:()=>new Response('{}',{status:402})}));
vi.mock('@/lib/dev-access',()=>({isDeveloperEmail:()=>false}));
vi.mock('@/lib/admin',()=>({isAdmin:()=>false}));
vi.mock('@/lib/prisma-helpers',()=>({ensureCompany:mocks.company}));
vi.mock('@/lib/website-scraper',()=>({scrapePage:mocks.scrape}));
vi.mock('@/lib/campaign-email',()=>({deliverCampaign:mocks.deliver,parseRecipients:(raw:unknown[])=>raw.flatMap(r=>String(r).split(/[\s,;]+/)).filter(x=>x.includes('@'))}));
vi.mock('@/lib/prisma',()=>({prisma:{user:{findUnique:mocks.user},blogPost:{findUnique:mocks.post,findFirst:mocks.post,findMany:mocks.posts,create:mocks.create,update:mocks.update},emailCampaign:{findUnique:mocks.campaign,findFirst:mocks.campaign,findMany:mocks.campaigns,create:mocks.create,update:mocks.update},socialPost:{findMany:mocks.posts,findFirst:mocks.post,create:mocks.create,update:mocks.update}}}));
import { POST as keywords } from '@/app/api/seo/keywords/route';
import { POST as ideas } from '@/app/api/seo/content-ideas/route';
import { POST as competitor } from '@/app/api/seo/competitors/route';
import { POST as siteAudit } from '@/app/api/seo/site-audit/route';
import { POST as social } from '@/app/api/social-caption/route';
import { POST as magnet } from '@/app/api/lead-magnet/route';
import { POST as drip } from '@/app/api/drip-campaign/route';
import { POST as translate } from '@/app/api/blog-translate/route';
import { POST as email, PUT as sendEmail } from '@/app/api/email-campaigns/route';
import { POST as saveSocial } from '@/app/api/social-caption/posts/route';
const request=(body:unknown,path='/api/test')=>new NextRequest('http://localhost'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const fixture={id:'post',companyId:'qa',title:'Choosing a cotton shirt',slug:'shirt',content:'Useful verified source material',excerpt:'Choose cotton',category:'Fashion',tags:['cotton']};
beforeEach(()=>{
  vi.resetAllMocks();
  mocks.session.mockResolvedValue({user:{email:'qa@example.invalid'}});
  mocks.user.mockResolvedValue({companyId:'qa'}); mocks.company.mockResolvedValue({id:'qa'});
  mocks.affordable.mockResolvedValue({ok:true,cost:20,balance:100}); mocks.charge.mockResolvedValue({ok:true,cost:20,balance:80});
  mocks.gate.mockResolvedValue({ok:true,companyId:'qa',commit:mocks.commit,rollback:mocks.rollback,usage:{}});
  mocks.ai.mockResolvedValue('{}'); mocks.studio.mockResolvedValue(null);
  mocks.post.mockResolvedValue(fixture); mocks.posts.mockResolvedValue([fixture]);
  mocks.create.mockImplementation(async({data})=>({id:'test',...data})); mocks.update.mockResolvedValue({id:'test'});
  mocks.campaign.mockResolvedValue({id:'mail',companyId:'qa',name:'Mail',subject:'Hello',content:'Hello',recipients:['qa@example.invalid']});
  mocks.scrape.mockResolvedValue({titleRaw:'Cotton shirts for work and weekends',description:'A'.repeat(140),techStack:'html',headings:['Shirts'],wordCount:700,h1Count:1,imgTotal:2,imgMissingAlt:0,hasViewport:true,hasCanonical:true,hasTwitterCard:true,hasFavicon:true,openGraph:{'og:title':'Shirts','og:description':'Cotton','og:image':'image'},jsonLd:[{}],pageLinks:['/a','/b','/c','/d','/e'],rawText:'Cotton shirts'});
  vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify(['shirt',[]]),{status:200})));
});
const endpoints=[['keywords',keywords],['ideas',ideas],['competitor',competitor],['siteAudit',siteAudit],['social',social],['magnet',magnet],['drip',drip],['translate',translate],['email',email]] as const;
describe('Marketing auth/input and successful output contracts (isolated providers/DB)',()=>{
  for(const[name,handler]of endpoints){
    it(`${name}: rejects anonymous callers without AI/database writes`,async()=>{mocks.session.mockResolvedValue(null);expect((await handler(request({}))).status).toBe(401);expect(mocks.ai).not.toHaveBeenCalled();expect(mocks.create).not.toHaveBeenCalled();});
  }
  for(const[name,handler]of endpoints.filter(([name])=>name!=='email')){
    it(`${name}: rejects an empty brief`,async()=>{expect((await handler(request({}))).status).toBe(400);expect(mocks.ai).not.toHaveBeenCalled();expect(mocks.charge).not.toHaveBeenCalled();});
  }
  it('keywords return labeled estimates and success-only credit charge',async()=>{mocks.ai.mockResolvedValue(JSON.stringify({keywords:[{keyword:'cotton shirt',volume:'Medium'}]}));const r=await keywords(request({keyword:'shirt'}));const j=await r.json();expect(r.status).toBe(200);expect(j.keywords[0].source).toBe('ai-estimate');expect(j.dataNote).toContain('estimates');expect(mocks.charge).toHaveBeenCalledOnce();});
  it('ideas return outlines',async()=>{mocks.ai.mockResolvedValue(JSON.stringify({ideas:[{title:'Shirt guide',outline:['fit','fabric']}]}));const r=await ideas(request({niche:'shirts'}));expect((await r.json()).ideas[0].outline).toHaveLength(2);});
  it('site audit delivers 15 measured on-page checks even when AI fails',async()=>{mocks.ai.mockRejectedValue(new Error('offline'));const r=await siteAudit(request({url:'https://example.com'}));const j=await r.json();expect(r.status).toBe(200);expect(j.checks).toHaveLength(15);expect(j.aiSummary).toBeNull();});
  it('unreachable site audit refuses without charging',async()=>{mocks.scrape.mockResolvedValue(null);expect((await siteAudit(request({url:'https://example.com'}))).status).toBe(502);expect(mocks.charge).not.toHaveBeenCalled();});
  it('competitor response identifies both scraped sites',async()=>{mocks.ai.mockResolvedValue(JSON.stringify({analysis:'Compare fabric',actionPlan:['Improve fit guide']}));const j=await(await competitor(request({yourUrl:'example.com',competitorUrl:'example.org'}))).json();expect(j.scrapedYours).toBe(true);expect(j.scrapedTheirs).toBe(true);});
  it('social success delivers selected platforms and bills after usable result',async()=>{mocks.ai.mockResolvedValue(JSON.stringify({platforms:[{platform:'twitter',caption:'Choose your fit.',hooks:['Shirt shopping?'],hashtags:['cotton']}]}));const r=await social(request({topic:'cotton shirt',platforms:['twitter']}));const j=await r.json();expect(r.status).toBe(200);expect(j.platforms[0].hashtags).toEqual(['#cotton']);expect(mocks.charge).toHaveBeenCalledOnce();});
  it('lead magnet rejects malformed output without charging',async()=>{mocks.ai.mockResolvedValue('not structured');expect((await magnet(request({blogId:'post',type:'checklist'}))).status).toBe(502);expect(mocks.charge).not.toHaveBeenCalled();});
  it('lead magnet enforces tenant ownership',async()=>{mocks.post.mockResolvedValue({...fixture,companyId:'other'});expect((await magnet(request({blogId:'post'}))).status).toBe(404);expect(mocks.ai).not.toHaveBeenCalled();});
  it('drip assembles a scoped sequence',async()=>{const j=await(await drip(request({blogIds:['post'],intervalDays:2}))).json();expect(j.campaign.emails[0].blogId).toBe('post');expect(mocks.posts.mock.calls[0][0].where.companyId).toBe('qa');});
  it('translation stores only in caller scope and charges after save',async()=>{mocks.post.mockResolvedValueOnce(fixture).mockResolvedValueOnce(null);mocks.ai.mockResolvedValue('कपास की शर्ट चुनें');const r=await translate(request({blogId:'post',targetLang:'hi'}));expect(r.status).toBe(200);expect(mocks.create).toHaveBeenCalledOnce();expect(mocks.charge).toHaveBeenCalledOnce();});
  it('campaign draft is created without sending',async()=>{const r=await email(request({name:'Test',subject:'Hello',content:'Hello',recipients:['qa@example.invalid']}));expect(r.status).toBe(201);expect(mocks.deliver).not.toHaveBeenCalled();});
  it('campaign send blocks another tenant',async()=>{mocks.campaign.mockResolvedValue({companyId:'other'});expect((await sendEmail(request({},'/api/email-campaigns?id=mail&action=send'))).status).toBe(403);expect(mocks.deliver).not.toHaveBeenCalled();});
  it('social saved status is a storage operation, not an external post',async()=>{const r=await saveSocial(request({topic:'Shirts',platforms:[{platform:'twitter',caption:'Cotton'}],status:'saved'}));expect(r.status).toBe(201);expect(mocks.ai).not.toHaveBeenCalled();});
});
describe('Premium-quality acceptance probes: failures identify release blockers',()=>{
  it('TOC and raw anchor cleanup preserves article body',()=>{expect(tidyBlogContent('# Title\n\n## Table of Contents\n[Guide](#guide)\n\n## Guide {#guide}\nUseful content')).toBe('## Guide\nUseful content');});
  it('meta description clamps to snippet size',()=>{expect(clampMetaDescription('Useful product advice '.repeat(25)).length).toBeLessThanOrEqual(158);});
  it('rejects thin prose',()=>{expect(blogQualityIssue('## Guide\nThin content',700,4)).not.toBeNull();});
  it('supports an FAQ heading instead of only Frequently Asked Questions',()=>{expect(blogQualityIssue('## FAQ\n### How?\nAnswer\n### Why?\nAnswer\n### When?\nAnswer\n### Which?\nAnswer',1,1,{requireFaq:true,minFaqQuestions:4})).toBeNull();});
  it('counts actual FAQ questions rather than punctuation in one sentence',()=>{expect(blogQualityIssue('## Frequently Asked Questions\nCould this be good????',1,1,{requireFaq:true,minFaqQuestions:4})).not.toBeNull();});
  it('preserves explicitly historical years in titles',()=>{expect(refreshStaleYears('Lessons from our 2025 launch',new Date('2026-12-17T12:00:00Z'))).toBe('Lessons from our 2025 launch');});
  it('does not bill for empty SEO ideas',async()=>{const r=await ideas(request({niche:'shirts'}));expect(r.status).not.toBe(200);expect(mocks.charge).not.toHaveBeenCalled();});
  it('does not bill for empty keyword research',async()=>{const r=await keywords(request({keyword:'shirts'}));expect(r.status).not.toBe(200);expect(mocks.charge).not.toHaveBeenCalled();});
  it('rejects captions beyond the full X character limit',async()=>{mocks.ai.mockResolvedValue(JSON.stringify({platforms:[{platform:'twitter',caption:'a'.repeat(400),hooks:['Hook'],hashtags:['cotton']}]}));const r=await social(request({topic:'shirt',platforms:['twitter']}));const j=await r.json();expect(r.status!==200||j.platforms[0].characterCount<=280).toBe(true);});
  it('rejects empty-caption platform objects',async()=>{mocks.ai.mockResolvedValue(JSON.stringify({platforms:[{platform:'twitter',caption:'',hooks:[],hashtags:[]}]}));const r=await social(request({topic:'shirt',platforms:['twitter']}));expect(r.status).not.toBe(200);expect(mocks.charge).not.toHaveBeenCalled();});
  it('does not accept unrequested social platforms',async()=>{mocks.ai.mockResolvedValue(JSON.stringify({platforms:[{platform:'facebook',caption:'Cotton',hooks:[],hashtags:[]}]}));const r=await social(request({topic:'shirt',platforms:['twitter']}));const j=await r.json();expect(r.status!==200||j.platforms.every((p:{platform:string})=>p.platform==='twitter')).toBe(true);});
  it('rejects empty structured lead magnet objects',async()=>{expect((await magnet(request({blogId:'post',type:'checklist'}))).status).not.toBe(200);expect(mocks.charge).not.toHaveBeenCalled();});
  it('translation does not save or bill empty provider output',async()=>{mocks.ai.mockResolvedValue('');mocks.post.mockResolvedValueOnce(fixture).mockResolvedValueOnce(null);expect((await translate(request({blogId:'post',targetLang:'hi'}))).status).not.toBe(200);expect(mocks.create).not.toHaveBeenCalled();});
  it('campaign all-recipient delivery failure rolls back allowance',async()=>{mocks.deliver.mockResolvedValue({total:1,sent:0,failed:1,failures:['rejected']});const r=await sendEmail(request({},'/api/email-campaigns?id=mail&action=send'));expect(r.status).not.toBe(200);expect(mocks.rollback).toHaveBeenCalled();});
});
