import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { VerificationFields } from '../components/verification-fields';
import { DEFAULT_VERIFICATION_FORM, normalizeVerificationForm, parseVerificationSubmission, VerificationFormError } from '../lib/verification-form';

test('custom address and select fields render with required labels and no preselected optional checkboxes',()=>{
  const config=structuredClone(DEFAULT_VERIFICATION_FORM);
  config.fields.find(field=>field.id==='address')!.enabled=true;
  config.fields.find(field=>field.id==='address')!.required=true;
  config.fields.push({id:'updates',type:'checkbox',label:{ar:'التحديثات',tr:'Güncellemeler',en:'Updates'},placeholder:{ar:'',en:'',tr:''},enabled:true,required:false,options:[]});
  const html=renderToStaticMarkup(<VerificationFields config={config} locale="ar" core={{name:'',phone:'',email:'',whatsapp:''}} answers={{}} onCoreChange={()=>{}} onAnswerChange={()=>{}}/>);
  assert.ok(html.includes('verification-address'));
  assert.ok(html.includes('العنوان *'));
  assert.ok(html.includes('type="checkbox"'));
  assert.equal(html.includes('checked=""'),false);
});
test('required custom fields, explicit consents, stale versions and safe contact defaults are validated consistently',()=>{
  const config=structuredClone(DEFAULT_VERIFICATION_FORM);
  config.fields.find(field=>field.id==='address')!.enabled=true;
  config.fields.find(field=>field.id==='address')!.required=true;
  const valid={name:'Test User',phone:'+905300000000',agreedToTerms:true,consents:{kvkk:true,terms:true},formVersion:'v1',answers:{address:'Test address'},locale:'ar'};
  assert.equal(parseVerificationSubmission(config,'v1',valid).snapshot.answers.find(answer=>answer.id==='address')?.value,'Test address');
  for(const patch of [{agreedToTerms:'true'},{consents:{kvkk:false,terms:true}},{formVersion:'old'},{answers:{address:''}}]) assert.throws(()=>parseVerificationSubmission(config,'v1',{...valid,...patch}),VerificationFormError);
  const invalid=structuredClone(config);invalid.fields.find(field=>field.id==='name')!.enabled=false;
  assert.throws(()=>normalizeVerificationForm(invalid),VerificationFormError);
});
